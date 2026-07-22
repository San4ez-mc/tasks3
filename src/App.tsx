import { useState } from 'react';
import { getToken, setToken, login } from './api';
import { GoalsView } from './GoalsView';
import { TasksView } from './TasksView';
import { DashboardView, ProjectsView, MembersView, WeeklyView, TemplatesView, SearchView } from './Views';

type Tab = 'dashboard' | 'goals' | 'tasks' | 'weekly' | 'projects' | 'members' | 'templates' | 'search';
const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Дашборд', icon: '📊' },
  { id: 'goals', label: 'Цілі', icon: '🎯' },
  { id: 'tasks', label: 'Задачі', icon: '✅' },
  { id: 'weekly', label: 'Тижневий план', icon: '🗓️' },
  { id: 'projects', label: 'Проєкти', icon: '📁' },
  { id: 'members', label: 'Команда', icon: '👥' },
  { id: 'templates', label: 'Шаблони', icon: '📋' },
  { id: 'search', label: 'Пошук', icon: '🔍' },
];

export function App() {
  const [token, setTok] = useState(getToken());
  const [tab, setTab] = useState<Tab>('dashboard');

  if (!token) return <LoginScreen />;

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
        {tab === 'dashboard' && <DashboardView />}
        {tab === 'goals' && <GoalsView />}
        {tab === 'tasks' && <TasksView />}
        {tab === 'weekly' && <WeeklyView />}
        {tab === 'projects' && <ProjectsView />}
        {tab === 'members' && <MembersView />}
        {tab === 'templates' && <TemplatesView />}
        {tab === 'search' && <SearchView />}
      </main>
    </div>
  );
}

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [tok, setTokVal] = useState('');

  async function doLogin() {
    if (!email.trim() || !password) { setErr('Введіть email і пароль.'); return; }
    setBusy(true); setErr('');
    try { await login(email.trim(), password); location.reload(); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="brand">🎯 FINEKO Трекер</div>
        <input placeholder="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && doLogin()} />
        {err && <p className="err" style={{ fontSize: 12, margin: 0 }}>{err}</p>}
        <button onClick={doLogin} disabled={busy}>{busy ? 'Вхід…' : 'Увійти'}</button>
        <a href="https://sso.fineko.space/authorize" className="muted" style={{ fontSize: 12, textAlign: 'center', textDecoration: 'none' }}>Увійти через FINEKO</a>
        <button className="sec" style={{ fontSize: 12 }} onClick={() => setShowToken((s) => !s)}>
          {showToken ? '▴ сховати' : '▾ увійти за API-токеном'}
        </button>
        {showToken && (
          <div style={{ display: 'flex', gap: 6 }}>
            <input style={{ flex: 1 }} placeholder="tt_api_…" value={tok} onChange={(e) => setTokVal(e.target.value)} />
            <button className="sec" onClick={() => { if (tok.trim()) { setToken(tok); location.reload(); } }}>OK</button>
          </div>
        )}
      </div>
    </div>
  );
}
