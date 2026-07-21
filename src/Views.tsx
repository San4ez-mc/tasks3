import { useEffect, useState } from 'react';
import { api, type DashboardSummary, type Project, type Member } from './api';

function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const run = () => { setLoading(true); setErr(''); fn().then(setData).catch((e) => setErr((e as Error).message)).finally(() => setLoading(false)); };
  useEffect(run, deps); // eslint-disable-line
  return { data, err, loading, reload: run };
}

// ── Дашборд ──
export function DashboardView() {
  const { data, err, loading, reload } = useAsync<DashboardSummary>(() => api.dashboard('month'));
  const s = data?.tasks_by_status;
  const tiles = [
    { label: 'Відкриті', v: s?.open ?? 0, c: 'var(--accent)' },
    { label: 'В процесі', v: s?.in_progress ?? 0, c: '#d29922' },
    { label: 'Виконані', v: s?.done ?? 0, c: 'var(--green)' },
    { label: 'Прострочені', v: data?.overdue ?? 0, c: 'var(--danger)' },
  ];
  return (
    <div>
      <div className="page-head"><h2>📊 Дашборд</h2><span className="muted" style={{ fontSize: 12 }}>за місяць</span>
        <button className="sec" style={{ marginLeft: 'auto' }} onClick={reload}>{loading ? '…' : '↻'}</button></div>
      {err && <p className="err">{err}</p>}
      <div className="tiles">
        {tiles.map((t) => (
          <div key={t.label} className="tile"><div className="tile-v" style={{ color: t.c }}>{t.v}</div><div className="tile-l">{t.label}</div></div>
        ))}
        <div className="tile"><div className="tile-v" style={{ color: 'var(--green)' }}>{data?.completion_rate ?? 0}%</div><div className="tile-l">Виконання</div></div>
      </div>
      <h3 style={{ fontSize: 14, marginTop: 22 }}>Топ виконавців</h3>
      <div className="task-list">
        {(data?.top_assignees || []).map((a, i) => (
          <div key={i} className="task-row" style={{ cursor: 'default' }}>
            <span className="badge">{i + 1}</span><span style={{ flex: 1 }}>{a.name || '—'}</span>
            <span className="muted">✅ {a.done}</span>
          </div>
        ))}
        {data && !data.top_assignees?.length && <p className="muted">Немає даних.</p>}
      </div>
    </div>
  );
}

// ── Проєкти ──
export function ProjectsView() {
  const { data, err, loading, reload } = useAsync<{ projects: Project[] }>(() => api.listProjects());
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  async function create() {
    if (!name.trim()) return;
    setCreating(true);
    try { await api.createProject(name.trim()); setName(''); reload(); } finally { setCreating(false); }
  }
  return (
    <div>
      <div className="page-head"><h2>📁 Проєкти</h2>
        <button className="sec" style={{ marginLeft: 'auto' }} onClick={reload}>{loading ? '…' : '↻'}</button></div>
      <div className="filters">
        <input placeholder="Назва нового проєкту" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} />
        <button onClick={create} disabled={creating}>{creating ? '…' : '+ Проєкт'}</button>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="task-list">
        {(data?.projects || []).map((p) => (
          <div key={p.id} className="task-row" style={{ cursor: 'default' }}>
            <span className={`badge ${p.status === 'active' ? 'done' : ''}`}>{p.status}</span>
            <span style={{ flex: 1 }}><span className="muted" style={{ fontSize: 11 }}>#{p.id}</span> {p.name}
              {p.description && <span className="muted" style={{ fontSize: 12 }}> · {p.description}</span>}</span>
            <span className="muted" style={{ fontSize: 12 }}>👥 {p.member_count}</span>
          </div>
        ))}
        {data && !data.projects?.length && <p className="muted">Проєктів немає.</p>}
      </div>
    </div>
  );
}

// ── Команда ──
export function MembersView() {
  const { data, err, loading, reload } = useAsync<{ members: Member[] }>(() => api.members());
  return (
    <div>
      <div className="page-head"><h2>👥 Команда</h2>
        <button className="sec" style={{ marginLeft: 'auto' }} onClick={reload}>{loading ? '…' : '↻'}</button></div>
      {err && <p className="err">{err}</p>}
      <div className="task-list">
        {(data?.members || []).map((m) => (
          <div key={m.id} className="task-row" style={{ cursor: 'default' }}>
            <span style={{ flex: 1 }}>{m.name || '—'} <span className="muted" style={{ fontSize: 12 }}>{m.email}</span></span>
            <span className="chip">{m.role}</span>
          </div>
        ))}
        {data && !data.members?.length && <p className="muted">Немає учасників.</p>}
      </div>
    </div>
  );
}
