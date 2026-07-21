import { useState } from 'react';
import { getToken, setToken } from './api';
import { GoalsView } from './GoalsView';
import { TasksView } from './TasksView';

type Tab = 'goals' | 'tasks';
const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'goals', label: 'Цілі', icon: '🎯' },
  { id: 'tasks', label: 'Задачі', icon: '✅' },
];

export function App() {
  const [token, setTok] = useState(getToken());
  const [tab, setTab] = useState<Tab>('goals');

  if (!token) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <div className="brand">🎯 FINEKO Трекер</div>
          <p className="muted" style={{ fontSize: 13 }}>Встав API-токен, щоб почати (тимчасово — до окремого входу).</p>
          <input placeholder="tt_api_…" onChange={(e) => setTok(e.target.value)} />
          <button onClick={() => { setToken(token); location.reload(); }}>Увійти</button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">🎯 FINEKO</div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={`nav-item ${tab === n.id ? 'active' : ''}`} onClick={() => setTab(n.id)}>
              <span>{n.icon}</span> {n.label}
            </button>
          ))}
        </nav>
        <button className="nav-item logout" onClick={() => { localStorage.removeItem('tracker_token'); setTok(''); }}>↩ Вийти</button>
      </aside>
      <main className="content">
        {tab === 'goals' && <GoalsView />}
        {tab === 'tasks' && <TasksView />}
      </main>
    </div>
  );
}
