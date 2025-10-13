export const API_BASE = '/api/v1';

async function req(path: string, init?: RequestInit) {
  const hasBody = !!init?.body;
  const headers = hasBody
    ? { 'Content-Type': 'application/json', ...(init?.headers || {}) }
    : { ...(init?.headers || {}) };
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: 'no-store' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export async function listSources(params: { type?: string; enabled?: boolean; page?: number; limit?: number; search?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.type) qs.set('type', params.type);
  if (typeof params.enabled === 'boolean') qs.set('enabled', String(params.enabled));
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search) qs.set('search', params.search);
  const url = `/sources${qs.toString() ? `?${qs.toString()}` : ''}`;
  return req(url);
}

export async function createSource(body: any) {
  return req('/sources', { method: 'POST', body: JSON.stringify(body) });
}

export async function updateSource(id: string, body: any) {
  return req(`/sources/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) });
}

export async function deleteSource(id: string) {
  return req(`/sources/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function crawlSourceNow(id: string) {
  return req(`/sources/${encodeURIComponent(id)}/crawl`, { method: 'POST' });
}

export async function retagRecent(body: { days?: number; limit?: number }) {
  return req('/tags:retag', { method: 'POST', body: JSON.stringify(body || {}) });
}

// Tags & Rules
export async function listTags(params: { page?: number; limit?: number; search?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search) qs.set('search', params.search);
  const url = `/tags${qs.toString() ? `?${qs.toString()}` : ''}`;
  return req(url);
}

export async function createTag(body: { slug: string; label: string; region?: string }) {
  return req('/tags', { method: 'POST', body: JSON.stringify(body) });
}

export async function updateTag(id: string, body: Partial<{ slug: string; label: string; region?: string }>) {
  return req(`/tags/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) });
}

export async function deleteTagApi(id: string) {
  return req(`/tags/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function listTagRules(tagId: string) {
  return req(`/tags/${encodeURIComponent(tagId)}/rules`);
}

export async function createTagRule(tagId: string, body: { pattern: string; field?: string; priority?: number }) {
  return req(`/tags/${encodeURIComponent(tagId)}/rules`, { method: 'POST', body: JSON.stringify(body) });
}

export async function deleteTagRule(ruleId: string) {
  return req(`/tag-rules/${encodeURIComponent(ruleId)}`, { method: 'DELETE' });
}

export async function listTagSources(tagId: string) {
  return req(`/tags/${encodeURIComponent(tagId)}/sources`);
}

export async function setTagSources(tagId: string, sourceIds: string[]) {
  return req(`/tags/${encodeURIComponent(tagId)}/sources`, { method: 'PUT', body: JSON.stringify({ sourceIds }) });
}

export async function getStats() {
  return req('/stats');
}

export async function syncSources(list: any[]) {
  return req('/sources:sync', { method: 'POST', body: JSON.stringify(Array.isArray(list) ? list : []) });
}


