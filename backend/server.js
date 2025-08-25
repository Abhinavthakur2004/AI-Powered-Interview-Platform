import dotenv from "dotenv";
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { OpenAI } from 'openai';
import { z } from 'zod';

const app = express();
app.use(express.json());
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN?.split(',') || '*',
  credentials: true
}));


dotenv.config();
// --- DB ---
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mock_interviewer';
await mongoose.connect(uri);

// --- Models ---
const AnswerSchema = new mongoose.Schema({
  text: String,
  score: Number,
  feedback: String
}, { _id: false });

const QuestionSchema = new mongoose.Schema({
  prompt: String
}, { _id: false });

const SessionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  topic: { type: String, required: true },
  difficulty: { type: String, enum: ['easy','medium','hard'], required: true },
  createdAt: { type: Date, default: Date.now },
  currentQuestionIndex: { type: Number, default: 0 },
  maxQuestions: { type: Number, default: 5 },
  completed: { type: Boolean, default: false },
  questions: [QuestionSchema],
  answers: [AnswerSchema]
});

const Session = mongoose.model('Session', SessionSchema);

// --- OpenAI (optional) ---
let openai = null;
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== "") {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  console.log("✅ OpenAI client initialized.");
} else {
  console.warn("⚠️ OPENAI_API_KEY not set. Falling back to sample questions/feedback.");
}


// --- Helpers ---
const TopicEnum = ['JavaScript','DBMS','Data Structures','System Design','CS Fundamentals'];

function mockUser(req) {
  // VERY simple mock auth. In production use proper auth (JWT etc.).
  return req.headers['x-user-id'] || 'demo-user';
}

async function generateQuestion({ topic, difficulty, previous, idx }) {
  if (!openai) {
    return `Sample ${topic} (${difficulty}) question #${idx+1}: Explain key concepts related to this topic.`;
  }

  const sys = `You are an interviewing assistant. Ask concise, pointed technical interview questions.
Topic: ${topic}. Difficulty: ${difficulty}.
Only return the question text. Do not include answers or explanations.`;
  const user = previous?.length
    ? `Ask the next distinct question number ${idx+1}. Previously asked: ${previous.join(' | ')}`
    : `Ask the first question.`;

  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user }
      ],
      temperature: 0.4
    });
    return resp.choices[0].message.content.trim();
  } catch (e) {
    return `Sample ${topic} (${difficulty}) question #${idx+1}: Explain key concepts related to this topic.`;
  }
}


async function evaluateAnswer({ topic, difficulty, question, answer }) {
  if (!openai) {
    return { score: 5, feedback: "Sample feedback (OpenAI key not set). Mentioned some points but missed depth." };
  }

  const sys = `You are a strict but encouraging technical interviewer.
Evaluate the candidate's answer to the question. Provide:
- score: integer 0-10 (JSON field)
- feedback: crisp 2-3 sentences with corrections and what was good (JSON field)
Respond ONLY with a valid JSON object: {"score": number, "feedback": "..."}`;

  const user = `Topic: ${topic} | Difficulty: ${difficulty}
Question: ${question}
Candidate answer: ${answer}`;

  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user }
      ],
      temperature: 0.2
    });
    const raw = resp.choices[0].message.content.trim();
    const parsed = JSON.parse(raw);
    return { score: parsed.score ?? 0, feedback: parsed.feedback ?? "No feedback." };
  } catch (e) {
    return { score: 5, feedback: "Sample feedback (error parsing AI response)." };
  }
}

// --- Validation Schemas ---
const StartSchema = z.object({
  topic: z.enum(/** @type {const} */ (TopicEnum)),
  difficulty: z.enum(['easy','medium','hard']),
  maxQuestions: z.number().min(1).max(10).optional()
});

const AnswerSchemaZ = z.object({
  answer: z.string().min(1, "Answer is required")
});

// --- Routes ---
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/session/start', async (req, res) => {
  const userId = mockUser(req);
  const parsed = StartSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { topic, difficulty, maxQuestions = 5 } = parsed.data;

  const first = await generateQuestion({ topic, difficulty, previous: [], idx: 0 });
  const session = await Session.create({
    userId, topic, difficulty, maxQuestions,
    questions: [{ prompt: first }],
    answers: []
  });
  res.json({ sessionId: session._id.toString(), question: first, index: 0, maxQuestions });
});

app.post('/api/session/:id/answer', async (req, res) => {
  const userId = mockUser(req);
  const { id } = req.params;
  const parsed = AnswerSchemaZ.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const sess = await Session.findOne({ _id: id, userId });
  if (!sess) return res.status(404).json({ error: "Session not found" });
  if (sess.completed) return res.status(400).json({ error: "Session already completed" });

  const qIdx = sess.currentQuestionIndex;
  const question = sess.questions[qIdx]?.prompt;
  if (!question) return res.status(400).json({ error: "No current question" });

  const { score, feedback } = await evaluateAnswer({
    topic: sess.topic,
    difficulty: sess.difficulty,
    question,
    answer: parsed.data.answer
  });

  sess.answers.push({ text: parsed.data.answer, score, feedback });
  sess.currentQuestionIndex += 1;

  let nextQuestion = null;
  if (sess.currentQuestionIndex < sess.maxQuestions) {
    const previous = sess.questions.map(q => q.prompt);
    nextQuestion = await generateQuestion({
      topic: sess.topic,
      difficulty: sess.difficulty,
      previous,
      idx: sess.currentQuestionIndex
    });
    sess.questions.push({ prompt: nextQuestion });
  } else {
    sess.completed = true;
  }

  await sess.save();
  res.json({
    done: sess.completed,
    feedback,
    score,
    nextIndex: sess.currentQuestionIndex,
    nextQuestion
  });
});

app.get('/api/session/:id', async (req, res) => {
  const userId = mockUser(req);
  const sess = await Session.findOne({ _id: req.params.id, userId });
  if (!sess) return res.status(404).json({ error: "Session not found" });
  res.json(sess);
});

app.get('/api/analytics', async (req, res) => {
  const userId = mockUser(req);
  const sessions = await Session.find({ userId, completed: true }).lean();
  const totalAnswers = sessions.reduce((a,s) => a + s.answers.length, 0);
  const avgScore = totalAnswers ? (sessions.flatMap(s => s.answers).reduce((a,b)=>a+(b.score||0),0) / totalAnswers) : 0;
  const byTopic = {};
  for (const s of sessions) {
    const scores = s.answers.map(a => a.score || 0);
    const avg = scores.length ? scores.reduce((x,y)=>x+y,0)/scores.length : 0;
    byTopic[s.topic] = byTopic[s.topic] || { sessions: 0, avgScore: 0 };
    byTopic[s.topic].sessions += 1;
    byTopic[s.topic].avgScore = Number(((byTopic[s.topic].avgScore * (byTopic[s.topic].sessions -1) + avg)/byTopic[s.topic].sessions).toFixed(2));
  }
  res.json({ totalSessions: sessions.length, totalAnswers, avgScore: Number(avgScore.toFixed(2)), byTopic });
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
