import { useEffect, useState } from 'react';
import { api, extractTree, childrenOf, type ResultNode } from './api';

export function GoalsView() {
  const [tree, setTree] = useState<ResultNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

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
        <button className="sec" onClick={load}>{loading ? '…' : '↻ Оновити'}</button>
      </div>
      {err && <p className="err">Помилка: {err}</p>}
      {loading && !tree.length && <p className="muted">Завантаження…</p>}
      {tree.map((n) => <Node key={n.id} node={n} depth={0} onChanged={load} />)}
      {!loading && !tree.length && !err && <p className="muted">Порожньо.</p>}
    </div>
  );
}

function Node({ node, depth, onChanged }: { node: ResultNode; depth: number; onChanged: () => void }) {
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
        <span className="title" style={{ opacity: done ? 0.55 : 1, textDecoration: done ? 'line-through' : 'none' }}>
          <span className="muted" style={{ fontSize: 11 }}>#{node.id}</span> {node.title || '—'}
        </span>
        {node.status && <span className={`badge ${done ? 'done' : ''}`}>{String(node.status)}</span>}
      </div>
      {open && kids.map((c) => <Node key={c.id} node={c} depth={depth + 1} onChanged={onChanged} />)}
    </div>
  );
}
