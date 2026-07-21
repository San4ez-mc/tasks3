import { useEffect, useState } from 'react';
import { api, type Task, type TaskFilters } from './api';

const STATUSES = ['', 'open', 'in_progress', 'done', 'cancelled'];
const STATUS_LABEL: Record<string, string> = { '': 'усі статуси', open: 'Відкрита', in_progress: 'В процесі', done: 'Виконано', cancelled: 'Скасовано' };

export function TasksView() {
  const [filters, setFilters] = useState<TaskFilters>({ limit: 50 });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true); setErr('');
    try {
      const r = await api.listTasks(filters);
      setTasks(r.tasks || []); setTotal(r.total || 0); setTotalTime(r.total_expected_time || 0);
    } catch (e) { setErr((e as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  const setF = (patch: Partial<TaskFilters>) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <div>
      <div className="page-head">
        <h2>✅ Задачі</h2>
        <span className="muted" style={{ fontSize: 12 }}>{total} задач · план {totalTime} хв</span>
        <button style={{ marginLeft: 'auto' }} onClick={() => setCreating(true)}>+ Задача</button>
        <button className="sec" onClick={load}>{loading ? '…' : '↻'}</button>
      </div>

      {/* Фільтри */}
      <div className="filters">
        <input placeholder="🔍 Пошук за назвою" value={filters.title_search || ''}
          onChange={(e) => setF({ title_search: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && load()} />
        <select value={filters.status || ''} onChange={(e) => { setF({ status: e.target.value }); }}>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <input type="date" title="Від" value={filters.date_from || ''} onChange={(e) => setF({ date_from: e.target.value })} />
        <input type="date" title="До" value={filters.date_to || ''} onChange={(e) => setF({ date_to: e.target.value })} />
        <button onClick={load}>Застосувати</button>
      </div>

      {err && <p className="err">Помилка: {err}</p>}

      <div className="task-list">
        {tasks.map((t) => (
          <div key={t.id} className="task-row" onClick={() => setSel(t)}>
            <span className={`badge ${t.status === 'done' ? 'done' : ''}`}>{STATUS_LABEL[t.status] || t.status}</span>
            <span className="title" style={{ flex: 1, opacity: t.status === 'done' ? 0.6 : 1 }}>
              <span className="muted" style={{ fontSize: 11 }}>#{t.id}</span> {t.title}
            </span>
            {t.type && <span className="chip">{t.type}</span>}
            {t.assignee?.name?.trim() && <span className="muted" style={{ fontSize: 12 }}>👤 {t.assignee.name}</span>}
            {t.due_date && <span className="muted" style={{ fontSize: 12 }}>📅 {t.due_date}</span>}
            {(t.expected_time || t.actual_time) ? <span className="muted" style={{ fontSize: 12 }}>⏱ {t.actual_time ?? 0}/{t.expected_time ?? 0}хв</span> : null}
          </div>
        ))}
        {!loading && !tasks.length && !err && <p className="muted">Задач не знайдено.</p>}
      </div>

      {sel && <TaskDetail task={sel} onClose={() => setSel(null)} onSaved={() => { setSel(null); load(); }} />}
      {creating && <TaskCreate onClose={() => setCreating(false)} onCreated={() => { setCreating(false); load(); }} />}
    </div>
  );
}

function TaskCreate({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [f, setF] = useState({ title: '', expected_result: '', description: '', due_date: '', expected_time: 30, actual_time: 30, priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  async function create() {
    if (!f.title.trim() || !f.expected_result.trim()) { setErr('Назва й очікуваний результат обовʼязкові.'); return; }
    setSaving(true); setErr('');
    try {
      await api.createTask({
        title: f.title, expected_result: f.expected_result, description: f.description || undefined,
        due_date: f.due_date || undefined, expected_time: f.expected_time, actual_time: Math.max(1, f.actual_time), priority: f.priority,
      });
      onCreated();
    } catch (e) { setErr((e as Error).message); setSaving(false); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3 style={{ margin: 0, fontSize: 16 }}>Нова задача</h3><button className="sec" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button></div>
        <Field label="Назва *"><input value={f.title} onChange={(e) => set('title', e.target.value)} autoFocus /></Field>
        <Field label="Очікуваний результат *"><textarea rows={2} value={f.expected_result} onChange={(e) => set('expected_result', e.target.value)} /></Field>
        <Field label="Опис"><textarea rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        <div className="grid2">
          <Field label="Дедлайн"><input type="date" value={f.due_date} onChange={(e) => set('due_date', e.target.value)} /></Field>
          <Field label="Пріоритет">
            <select value={f.priority} onChange={(e) => set('priority', e.target.value)}>
              <option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий</option>
            </select>
          </Field>
          <Field label="Очікуваний час (хв)"><input type="number" value={f.expected_time} onChange={(e) => set('expected_time', Number(e.target.value))} /></Field>
          <Field label="Факт. час (хв) *"><input type="number" value={f.actual_time} onChange={(e) => set('actual_time', Number(e.target.value))} /></Field>
        </div>
        {err && <p className="err">{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={create} disabled={saving}>{saving ? 'Створюю…' : '＋ Створити'}</button>
          <button className="sec" onClick={onClose}>Скасувати</button>
        </div>
      </div>
    </div>
  );
}

function TaskDetail({ task, onClose, onSaved }: { task: Task; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Task>(task);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof Task, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    setSaving(true); setErr('');
    try {
      await api.updateTask(task.id, {
        title: f.title, description: f.description, status: f.status,
        expected_result: f.expected_result, actual_result: f.actual_result,
        expected_time: f.expected_time, actual_time: f.actual_time, due_date: f.due_date,
      });
      onSaved();
    } catch (e) { setErr((e as Error).message); setSaving(false); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <span className="muted">#{task.id}</span>
          <input className="title-input" value={f.title || ''} onChange={(e) => set('title', e.target.value)} />
          <button className="sec" onClick={onClose}>✕</button>
        </div>
        <div className="grid2">
          <Field label="Статус">
            <select value={f.status || ''} onChange={(e) => set('status', e.target.value)}>
              {STATUSES.filter(Boolean).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </Field>
          <Field label="Дедлайн"><input type="date" value={f.due_date || ''} onChange={(e) => set('due_date', e.target.value)} /></Field>
          <Field label="Очікуваний час (хв)"><input type="number" value={f.expected_time ?? ''} onChange={(e) => set('expected_time', Number(e.target.value) || null)} /></Field>
          <Field label="Фактичний час (хв)"><input type="number" value={f.actual_time ?? ''} onChange={(e) => set('actual_time', Number(e.target.value) || null)} /></Field>
        </div>
        <Field label="Опис"><textarea rows={3} value={f.description || ''} onChange={(e) => set('description', e.target.value)} /></Field>
        <Field label="Очікуваний результат"><textarea rows={2} value={f.expected_result || ''} onChange={(e) => set('expected_result', e.target.value)} /></Field>
        <Field label="Фактичний результат"><textarea rows={2} value={f.actual_result || ''} onChange={(e) => set('actual_result', e.target.value)} /></Field>
        {task.assignee?.name?.trim() && <p className="muted" style={{ fontSize: 12 }}>Виконавець: {task.assignee.name}</p>}
        {err && <p className="err">{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={save} disabled={saving}>{saving ? 'Зберігаю…' : '💾 Зберегти'}</button>
          <button className="sec" onClick={onClose}>Скасувати</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="field"><label>{label}</label>{children}</div>;
}
