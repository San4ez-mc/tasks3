import { useEffect, useState } from 'react';
import { api, getToken, setToken, extractTree, childrenOf, type ResultNode } from './api';

export function App() {
  const [token, setTok] = useState(getToken());
  const [tree, setTree] = useState<ResultNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  async function load() {
    setLoading(true); setErr('');
    try { setTree(extractTree(await api.results())); }
    catch (e) { setErr((e as Error).message); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (getToken()) load(); }, []);

  if (!token) {
    return (
      <div className="wrap">
        <h1>🎯 FINEKO Трекер (next)</h1>
        <p className="muted">Встав API-токен трекера, щоб почати (тимчасово — до окремого входу).</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ flex: 1 }} placeholder="tt_api_… або vec-токен" onChange={(e) => setTok(e.target.value)} />
          <button onClick={() => { setToken(token); load(); }}>Увійти</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="topbar">
        <h1>🎯 FINEKO Трекер (next)</h1>
        <span className="muted" style={{ fontSize: 12 }}>strangler над /api/v1</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button className="sec" onClick={load}>{loading ? '…' : '↻ Оновити'}</button>
          <button className="sec" onClick={() => { localStorage.removeItem('tracker_token'); setTok(''); }}>Вийти</button>
        </div>
      </div>
      <div className="wrap">
        {err && <p className="err">Помилка: {err}</p>}
        {loading && !tree.length && <p className="muted">Завантаження…</p>}
        {tree.map((n) => <Node key={n.id} node={n} depth={0} onChanged={load} />)}
        {!loading && !tree.length && !err && <p className="muted">Порожньо.</p>}
      </div>
    </>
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
    <div className="node" style={{ marginLeft: depth ? 0 : 0 }}>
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
