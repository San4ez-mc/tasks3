import { useEffect, useState } from 'react';
import { api, extractTree, childrenOf, type ResultNode } from './api';

export function GoalsView() {
  const [tree, setTree] = useState<ResultNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<number | null>(null);
  const [creatingUnder, setCreatingUnder] = useState<number | null | undefined>(undefined); // undefined=закрито, null=коренева, number=підціль

  async function load() {
    setLoading(true); setErr('');
    try { setTree(extractTree(await api.results())); }
    catch (e) { setErr((e as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="page-head">
        <h2>🎯 Цілі</h2>
        <button style={{ marginLeft: 'auto' }} onClick={() => setCreatingUnder(null)}>+ Ціль</button>
        <button className="sec" onClick={load}>{loading ? '…' : '↻'}</button>
      </div>
      {err && <p className="err">Помилка: {err}</p>}
      {loading && !tree.length && <p className="muted">Завантаження…</p>}
      {tree.map((n) => <Node key={n.id} node={n} depth={0} onChanged={load} onOpen={setSel} onAddSub={setCreatingUnder} />)}
      {!loading && !tree.length && !err && <p className="muted">Порожньо.</p>}

      {sel != null && <GoalDetail id={sel} onClose={() => setSel(null)} onChanged={() => { setSel(null); load(); }} onAddSub={(pid) => { setSel(null); setCreatingUnder(pid); }} />}
      {creatingUnder !== undefined && <GoalCreate parentId={creatingUnder} onClose={() => setCreatingUnder(undefined)} onCreated={() => { setCreatingUnder(undefined); load(); }} />}
    </div>
  );
}

function Node({ node, depth, onChanged, onOpen, onAddSub }: {
  node: ResultNode; depth: number; onChanged: () => void; onOpen: (id: number) => void; onAddSub: (pid: number) => void;
}) {
  const kids = childrenOf(node);
  const [open, setOpen] = useState(depth < 1);
  const [busy, setBusy] = useState(false);
  const done = String(node.status) === 'done';

  async function toggleDone() {
    setBusy(true);
    try { await api.updateResult(node.id, { status: done ? 'active' : 'done' }); onChanged(); }
    finally { setBusy(false); }
  }

  return (
    <div className="node">
      <div className="row">
        <span className="caret" onClick={() => setOpen((o) => !o)}>{kids.length ? (open ? '▾' : '▸') : '·'}</span>
        <input type="checkbox" checked={done} disabled={busy} onChange={toggleDone} title="Позначити виконаною" />
        <span className="title" style={{ flex: 1, cursor: 'pointer', opacity: done ? 0.55 : 1, textDecoration: done ? 'line-through' : 'none' }}
          onClick={() => onOpen(node.id)} title="Відкрити деталі">
          <span className="muted" style={{ fontSize: 11 }}>#{node.id}</span> {node.title || '—'}
        </span>
        {node.status && <span className={`badge ${done ? 'done' : ''}`}>{String(node.status)}</span>}
        <button className="mini" title="Додати підціль" onClick={() => onAddSub(node.id)}>＋</button>
      </div>
      {open && kids.map((c) => <Node key={c.id} node={c} depth={depth + 1} onChanged={onChanged} onOpen={onOpen} onAddSub={onAddSub} />)}
    </div>
  );
}

const R_STATUS = ['active', 'in_progress', 'done', 'cancelled'];
function GoalDetail({ id, onClose, onChanged, onAddSub }: { id: number; onClose: () => void; onChanged: () => void; onAddSub: (pid: number) => void }) {
  const [f, setF] = useState<ResultNode | null>(null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { api.getResult(id).then(setF).catch((e) => setErr((e as Error).message)); }, [id]);
  const set = (k: string, v: unknown) => setF((p) => (p ? { ...p, [k]: v } : p));

  async function save() {
    if (!f) return;
    setSaving(true); setErr('');
    try { await api.updateResult(id, { title: f.title, description: f.description, expected_result: f.expected_result, status: f.status }); onChanged(); }
    catch (e) { setErr((e as Error).message); setSaving(false); }
  }
  async function del() {
    if (!confirm('Видалити ціль?')) return;
    setSaving(true);
    try { await api.deleteResult(id); onChanged(); } catch (e) { setErr((e as Error).message); setSaving(false); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><span className="muted">Ціль #{id}</span><button className="sec" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button></div>
        {!f && !err && <p className="muted">Завантаження…</p>}
        {err && <p className="err">{err}</p>}
        {f && (<>
          <div className="field"><label>Назва</label><input value={String(f.title || '')} onChange={(e) => set('title', e.target.value)} /></div>
          <div className="field"><label>Статус</label>
            <select value={String(f.status || 'active')} onChange={(e) => set('status', e.target.value)}>
              {R_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field"><label>Опис</label><textarea rows={3} value={String(f.description || '')} onChange={(e) => set('description', e.target.value)} /></div>
          <div className="field"><label>Очікуваний результат</label><textarea rows={2} value={String((f as any).expected_result || '')} onChange={(e) => set('expected_result', e.target.value)} /></div>
          {(f as any).assignee?.name?.trim() && <p className="muted" style={{ fontSize: 12 }}>Відповідальний: {(f as any).assignee.name}</p>}
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <button onClick={save} disabled={saving}>{saving ? '…' : '💾 Зберегти'}</button>
            <button className="sec" onClick={() => onAddSub(id)}>＋ Підціль</button>
            <button className="sec" style={{ marginLeft: 'auto', color: 'var(--danger)' }} onClick={del} disabled={saving}>🗑 Видалити</button>
          </div>
        </>)}
      </div>
    </div>
  );
}

function GoalCreate({ parentId, onClose, onCreated }: { parentId: number | null; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  async function create() {
    if (!title.trim()) { setErr('Назва обовʼязкова.'); return; }
    setSaving(true); setErr('');
    try { await api.createResult({ title: title.trim(), parent_id: parentId ?? undefined, description: desc || undefined }); onCreated(); }
    catch (e) { setErr((e as Error).message); setSaving(false); }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3 style={{ margin: 0, fontSize: 16 }}>{parentId ? 'Нова підціль' : 'Нова ціль'}</h3><button className="sec" style={{ marginLeft: 'auto' }} onClick={onClose}>✕</button></div>
        <div className="field"><label>Назва *</label><input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && create()} /></div>
        <div className="field"><label>Опис</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        {err && <p className="err">{err}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={create} disabled={saving}>{saving ? '…' : '＋ Створити'}</button>
          <button className="sec" onClick={onClose}>Скасувати</button>
        </div>
      </div>
    </div>
  );
}
