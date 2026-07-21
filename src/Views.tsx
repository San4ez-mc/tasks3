import { useEffect, useState } from 'react';
import { api, type DashboardSummary, type Project, type Member, type WeeklyPlan, type Template } from './api';

const DOW = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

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

// ── Тижневий план ──
export function WeeklyView() {
  const { data, err, loading, reload } = useAsync<WeeklyPlan>(() => api.weeklyPlan());
  const [addDay, setAddDay] = useState<number | null>(null);
  const byDay = (d: number) => (data?.items || []).filter((i) => i.day_of_week === d).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  return (
    <div>
      <div className="page-head"><h2>🗓️ Тижневий план</h2>
        {data?.week_start && <span className="muted" style={{ fontSize: 12 }}>тиждень від {data.week_start}</span>}
        <button className="sec" style={{ marginLeft: 'auto' }} onClick={reload}>{loading ? '…' : '↻'}</button></div>
      {err && <p className="err">{err}</p>}
      <div className="week-grid">
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <div key={d} className="week-col">
            <div className="week-dow">{DOW[d]}</div>
            {byDay(d).map((i) => (
              <div key={i.id} className="week-item" style={{ opacity: i.done ? 0.7 : 1 }}>
                {i.time && <span className="muted" style={{ fontSize: 11 }}>{i.time}</span>} {i.title}
                {i.done && <span className="badge done" style={{ marginLeft: 4 }}>✓</span>}
                {(i.expected_time || i.actual_time) ? <div className="muted" style={{ fontSize: 10 }}>⏱ {i.actual_time ?? 0}/{i.expected_time ?? 0}хв</div> : null}
                {(i.fact_notes || i.actual_result) && <div className="week-fact">📝 {i.fact_notes || i.actual_result}</div>}
              </div>
            ))}
            <button className="mini" style={{ width: '100%', marginTop: 4 }} onClick={() => setAddDay(d)}>＋</button>
          </div>
        ))}
      </div>
      {addDay != null && <WeeklyItemAdd day={addDay} weekStart={data?.week_start} onClose={() => setAddDay(null)} onAdded={() => { setAddDay(null); reload(); }} />}
    </div>
  );
}

function WeeklyItemAdd({ day, weekStart, onClose, onAdded }: { day: number; weekStart?: string; onClose: () => void; onAdded: () => void }) {
  const [f, setF] = useState({ title: '', expected_result: '', actual_time: 30, time: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  async function add() {
    if (!f.title.trim() || !f.expected_result.trim()) { setErr('Назва й очікуваний результат обовʼязкові.'); return; }
    setSaving(true); setErr('');
    try {
      await api.weeklyAddItem({ day_of_week: day, title: f.title, expected_result: f.expected_result, actual_time: Math.max(1, f.actual_time), time: f.time || undefined, week_start_date: weekStart });
      onAdded();
    } catch (e) { setErr((e as Error).message); setSaving(false); }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3 style={{ margin: 0, fontSize: 16 }}>Пункт плану — {DOW[day]}</h3><button className="sec" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button></div>
        <div className="field"><label>Назва *</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus /></div>
        <div className="field"><label>Очікуваний результат *</label><textarea rows={2} value={f.expected_result} onChange={(e) => setF({ ...f, expected_result: e.target.value })} /></div>
        <div className="grid2">
          <div className="field"><label>Час</label><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></div>
          <div className="field"><label>Факт. час (хв) *</label><input type="number" value={f.actual_time} onChange={(e) => setF({ ...f, actual_time: Number(e.target.value) })} /></div>
        </div>
        {err && <p className="err">{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={add} disabled={saving}>{saving ? '…' : '＋ Додати'}</button>
          <button className="sec" onClick={onClose}>Скасувати</button>
        </div>
      </div>
    </div>
  );
}

// ── Шаблони ──
export function TemplatesView() {
  const { data, err, loading, reload } = useAsync<{ templates: Template[] }>(() => api.templates());
  return (
    <div>
      <div className="page-head"><h2>📋 Шаблони</h2>
        <button className="sec" style={{ marginLeft: 'auto' }} onClick={reload}>{loading ? '…' : '↻'}</button></div>
      {err && <p className="err">{err}</p>}
      <div className="task-list">
        {(data?.templates || []).map((t) => (
          <div key={t.id} className="task-row" style={{ cursor: 'default' }}>
            <span style={{ flex: 1 }}><span className="muted" style={{ fontSize: 11 }}>#{t.id}</span> {t.title}</span>
            <span className="chip">{t.repeat_type}</span>
            {Array.isArray(t.assignee_ids) && t.assignee_ids.length ? <span className="muted" style={{ fontSize: 12 }}>👤 {t.assignee_ids.length}</span> : null}
          </div>
        ))}
        {data && !data.templates?.length && <p className="muted">Шаблонів немає.</p>}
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
