// Клієнт до PHP-ядра трекера (/api/v1). Bearer-токен зберігається локально
// (тимчасово — до окремого login-ендпоінта; strangler-зріз 1).

const BASE = '/api/v1';

export function getToken(): string {
  return localStorage.getItem('tracker_token') || '';
}
export function setToken(t: string) {
  localStorage.setItem('tracker_token', t.trim());
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

export type ResultNode = {
  id: number;
  title?: string;
  status?: string;
  children?: ResultNode[];
  results?: ResultNode[];
  [k: string]: unknown;
};

export const api = {
  results: () => req<{ result?: ResultNode; data?: ResultNode } | ResultNode>('/results'),
  updateResult: (id: number, fields: Record<string, unknown>) =>
    req(`/results/${id}`, { method: 'PATCH', body: JSON.stringify({ fields }) }),
  createTask: (body: Record<string, unknown>) =>
    req('/tasks', { method: 'POST', body: JSON.stringify(body) }),
};

// Дерево з різних форматів відповіді
export function extractTree(resp: unknown): ResultNode[] {
  const r = (resp as any)?.result ?? (resp as any)?.data ?? resp;
  if (Array.isArray(r)) return r as ResultNode[];
  return r ? [r as ResultNode] : [];
}
export function childrenOf(n: ResultNode): ResultNode[] {
  return n.children ?? n.results ?? [];
}
