import React, { useEffect, useState } from "react";
import { useAppStore } from './store';

function Header() {
  return (
    <header className="sticky top-0 bg-gradient-to-r from-purple-600 via-pink-500 to-red-500 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight drop-shadow-lg">AI Mock Interviewer</h1>
        <a href="https://example.com" className="text-sm text-white/80 hover:text-white transition">Docs</a>
      </div>
    </header>
  )
}

function TopicPicker() {
  const { topic, difficulty, setField, startSession, loading } = useAppStore();
  return (
    <div className="bg-white/80 backdrop-blur rounded-3xl p-6 shadow-2xl border border-gray-200">
      <h2 className="text-lg font-semibold mb-4 text-gray-700">Choose Your Topic & Difficulty</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-gray-600">Topic</span>
          <select className="rounded-xl border px-4 py-2 hover:shadow-md transition" value={topic} onChange={e=>setField('topic', e.target.value)}>
            <option>JavaScript</option>
            <option>DBMS</option>
            <option>Data Structures</option>
            <option>System Design</option>
            <option>CS Fundamentals</option>
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-sm text-gray-600">Difficulty</span>
          <select className="rounded-xl border px-4 py-2 hover:shadow-md transition" value={difficulty} onChange={e=>setField('difficulty', e.target.value)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <div className="flex items-end">
          <button 
            onClick={startSession} 
            disabled={loading} 
            className="w-full rounded-2xl bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 text-white px-6 py-3 font-semibold hover:scale-105 transition transform disabled:opacity-50">
            {loading ? 'Starting…' : 'Start Interview'}
          </button>
        </div>
      </div>
    </div>
  )
}

function InterviewPanel() {
  const { question, index, maxQuestions, submitAnswer, sessionId, loading } = useAppStore();
  const [answer, setAnswer] = useState('');
  const [log, setLog] = useState([]);

  if (!sessionId) return <p className="text-gray-400 italic mt-6">Start a session to begin your mock interview.</p>

  const onSubmit = async () => {
    if (!answer.trim()) return;
    const resp = await submitAnswer(answer.trim());
    setLog(prev => [...prev, { q: question, a: answer.trim(), score: resp.score, feedback: resp.feedback }]);
    setAnswer('');
  };

  return (
    <div className="bg-white/80 backdrop-blur rounded-3xl p-6 shadow-2xl border border-gray-200 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-500">Question {index + 1} of {maxQuestions || '—'}</div>
        <div className={`text-xs px-2 py-1 rounded-full font-semibold ${loading ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
          {loading ? 'Thinking…' : 'Live'}
        </div>
      </div>

      <div className="rounded-xl border p-4 min-h-[100px] bg-gray-50 shadow-inner text-gray-800">
        {question || 'Session complete! Check your analytics below.'}
      </div>

      {question && (
        <div className="mt-4">
          <textarea
            className="w-full rounded-xl border p-4 min-h-[140px] bg-gray-50 shadow-inner focus:outline-none focus:ring-2 focus:ring-purple-400"
            placeholder="Type your answer here…"
            value={answer}
            onChange={e => setAnswer(e.target.value)}
          />
          <div className="mt-3 flex justify-end">
            <button
              onClick={onSubmit}
              disabled={loading}
              className="rounded-2xl bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 text-white px-6 py-2 font-semibold hover:scale-105 transition transform disabled:opacity-50"
            >
              Submit Answer
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {log.map((row, i) => (
          <div key={i} className="rounded-xl border p-4 bg-white/70 shadow-md">
            <div className="text-sm font-medium text-purple-700">Q{i+1}: {row.q}</div>
            <div className="mt-2 text-gray-600"><span className="font-medium">Your answer:</span> {row.a}</div>
            <div className="mt-2 text-sm text-gray-700"><span className="font-medium">Score:</span> {row.score}/10</div>
            <div className="text-sm text-gray-700"><span className="font-medium">Feedback:</span> {row.feedback}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Analytics() {
  const { fetchAnalytics } = useAppStore();
  const [data, setData] = useState(null);
  useEffect(()=>{ fetchAnalytics().then(setData) }, []);
  if (!data) return null;

  return (
    <div className="bg-white/80 backdrop-blur rounded-3xl p-6 shadow-2xl border border-gray-200 mt-6">
      <h3 className="text-xl font-semibold text-purple-700">Analytics</h3>
      <div className="grid sm:grid-cols-3 gap-4 mt-4">
        <div className="rounded-xl border p-4 bg-gray-50 shadow-md text-center">
          <div className="text-xs text-gray-500">Total Sessions</div>
          <div className="text-2xl font-bold">{data.totalSessions}</div>
        </div>
        <div className="rounded-xl border p-4 bg-gray-50 shadow-md text-center">
          <div className="text-xs text-gray-500">Total Answers</div>
          <div className="text-2xl font-bold">{data.totalAnswers}</div>
        </div>
        <div className="rounded-xl border p-4 bg-gray-50 shadow-md text-center">
          <div className="text-xs text-gray-500">Average Score</div>
          <div className="text-2xl font-bold">{data.avgScore}</div>
        </div>
      </div>

      {data.byTopic && (
        <div className="mt-6">
          <h4 className="font-medium text-gray-700 mb-2">By Topic</h4>
          <div className="grid sm:grid-cols-2 gap-3">
            {Object.entries(data.byTopic).map(([topic, v]) => (
              <div key={topic} className="rounded-xl border p-4 bg-gray-50 shadow-md flex items-center justify-between">
                <div>
                  <div className="font-medium text-purple-700">{topic}</div>
                  <div className="text-xs text-gray-500">{v.sessions} sessions</div>
                </div>
                <div className="text-lg font-bold">{v.avgScore}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-pink-50 to-red-50">
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <TopicPicker />
        <InterviewPanel />
        <Analytics />
      </main>
      <footer className="text-sm text-gray-500 text-center py-6">
        Built with React + Tailwind + Node + MongoDB 💜
      </footer>
    </div>
  )
}
