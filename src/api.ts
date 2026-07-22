// Клієнт до PHP-ядра трекера (/api/v1). Bearer-токен зберігається локально
// (тимчасово — до окремого login-ендпоінта; strangler-зріз 1).

const BASE = '/api/v1';

export function getToken(): string {
  return localStorage.getItem('tracker_token') || '';
}
export function setToken(t: string) {
  localStorage.setItem('tracker_token', t.trim());
}

// #326 Вхід email+пароль → API-токен (публічний ендпоінт, без Bearer).
export async function login(email: string, password: string): Promise<{ token: string; user?: unknown }> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.token) throw new Error(j.error || `HTTP ${res.status}`);
  setToken(j.token);
  return j;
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

export type Task = {
  id: number;
  title: string;
  status: string;
  assignee?: { id: number; name: string };
  due_date?: string | null;
  result_id?: number | null;
  description?: string | null;
  expected_result?: string | null;
  expected_time?: number | null;
  actual_time?: number | null;
  actual_result?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  type?: string | null;
  reporter_id?: number | null;
};

export type TaskFilters = {
  status?: string;
  assignee_id?: number;
  result_id?: number;
  date_from?: string;
  date_to?: string;
  title_search?: string;
  limit?: number;
};

function qs(params: Record<string, unknown>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== 0) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const api = {
  results: () => req<{ result?: ResultNode; data?: ResultNode } | ResultNode>('/results'),
  getResult: (id: number) => req<ResultNode>(`/results/${id}`),
  updateResult: (id: number, fields: Record<string, unknown>) =>
    req(`/results/${id}`, { method: 'PATCH', body: JSON.stringify({ fields }) }),
  createResult: (body: { title: string; parent_id?: number; description?: string; expected_result?: string }) =>
    req('/results', { method: 'POST', body: JSON.stringify(body) }),
  deleteResult: (id: number) => req(`/results/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm: true }) }),

  listTasks: (f: TaskFilters = {}) =>
    req<{ tasks: Task[]; total: number; total_expected_time: number }>(`/tasks${qs(f as Record<string, unknown>)}`),
  getTask: (id: number) => req<{ task: Task } | Task>(`/tasks/${id}`),
  updateTask: (id: number, fields: Record<string, unknown>) =>
    req(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(fields) }),
  createTask: (body: Record<string, unknown>) =>
    req('/tasks', { method: 'POST', body: JSON.stringify(body) }),

  dashboard: (period = 'month') =>
    req<DashboardSummary>(`/dashboard/summary${qs({ period })}`),
  listProjects: () => req<{ projects: Project[]; total: number }>('/projects'),
  createProject: (name: string, description = '') =>
    req('/projects', { method: 'POST', body: JSON.stringify({ name, description }) }),
  members: () => req<{ members: Member[] }>('/company/members'),

  weeklyPlan: (weekStart?: string) =>
    req<WeeklyPlan>(`/weekly-plans${qs({ week_start_date: weekStart })}`),
  weeklyAddItem: (body: { day_of_week: number; title: string; expected_result: string; actual_time: number; time?: string; week_start_date?: string }) =>
    req('/weekly-plans/items', { method: 'POST', body: JSON.stringify(body) }),
  templates: () => req<{ templates: Template[] }>('/templates'),
  createTemplate: (body: { title: string; repeat_type: string; repeat_day?: string; assignee_ids?: number[] }) =>
    req('/templates', { method: 'POST', body: JSON.stringify(body) }),
  updateTemplate: (id: number, fields: Record<string, unknown>) =>
    req(`/templates/${id}`, { method: 'PATCH', body: JSON.stringify(fields) }),
  deleteTemplate: (id: number) => req(`/templates/${id}`, { method: 'DELETE', body: JSON.stringify({ confirm: true }) }),

  getProject: (id: number) => req(`/projects/${id}`),
  updateProject: (id: number, fields: { name?: string; description?: string; status?: string }) =>
    req(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(fields) }),

  search: (q: string) => req<{
    query: string;
    tasks: { id: number; title: string; status: string }[];
    results: { id: number; title: string }[];
    projects: { id: number; name: string }[];
  }>(`/search${qs({ q })}`),
};

export type WeeklyItem = {
  id: number; day_of_week: number; time?: string | null; title: string; done: boolean;
  expected_time?: number | null; actual_time?: number | null; type?: string | null;
  fact_notes?: string | null; actual_result?: string | null; expected_result?: string | null;
  linked_task?: { id: number; status: string } | null;
};
export type WeeklyPlan = { plan_id: number | null; week_start: string; items: WeeklyItem[] };
export type Template = { id: number; title: string; repeat_type: string; repeat_day?: unknown; assignee_ids?: number[] };

export type DashboardSummary = {
  period?: string;
  tasks_by_status: { open: number; in_progress: number; done: number; cancelled: number };
  completion_rate: number;
  overdue: number;
  top_assignees: { name: string; done: number }[];
};
export type Project = { id: number; name: string; description: string; status: string; member_count: number; created_at: string };
export type Member = { id: number; name: string; email: string; role: string };

// Дерево з різних форматів відповіді
export function extractTree(resp: unknown): ResultNode[] {
  const r = (resp as any)?.result ?? (resp as any)?.data ?? resp;
  if (Array.isArray(r)) return r as ResultNode[];
  return r ? [r as ResultNode] : [];
}
export function childrenOf(n: ResultNode): ResultNode[] {
  return n.children ?? n.results ?? [];
}
