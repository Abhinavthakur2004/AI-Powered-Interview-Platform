import { create } from 'zustand'

export const useAppStore = create((set, get) => ({
  apiBase: import.meta.env.VITE_API_BASE || 'http://localhost:5000',
  sessionId: null,
  question: null,
  index: 0,
  maxQuestions: 0,
  topic: 'JavaScript',
  difficulty: 'easy',
  loading: false,
  setField: (k,v)=>set({ [k]: v }),
  async startSession() {
    const { apiBase, topic, difficulty } = get();
    set({ loading: true });
    const res = await fetch(`${apiBase}/api/session/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, difficulty })
    });
    const data = await res.json();
    set({ sessionId: data.sessionId, question: data.question, index: data.index, maxQuestions: data.maxQuestions, loading: false });
  },
  async submitAnswer(answer) {
    const { apiBase, sessionId } = get();
    set({ loading: true });
    const res = await fetch(`${apiBase}/api/session/${sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer })
    });
    const data = await res.json();
    set({
      question: data.nextQuestion,
      index: data.nextIndex,
      loading: false
    });
    return data;
  },
  async fetchAnalytics() {
    const { apiBase } = get();
    const res = await fetch(`${apiBase}/api/analytics`);
    return await res.json();
  }
}))
