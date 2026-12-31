'use client';
import { AdminApp } from './AdminApp';
import { ApiError, type AdminApi } from './kit';
const read = async (r: Response) => { const j = await r.json().catch(() => ({ code: 'SERVER' })) as { data?: unknown; code?: string; detail?: string }; if (!r.ok || j.code) throw new ApiError(j.code ?? 'SERVER', j.detail); return j.data; };
const api: AdminApi = {
  demo: false, asset: p => p,
  async call(action, args) { return await read(await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, args }), signal: AbortSignal.timeout(20000) })) as never; },
  async upload(f) { const b = new FormData(); b.set('file', f); return await read(await fetch('/api/admin/upload', { method: 'POST', body: b })) as string; },
};
export const AdminLive = () => <AdminApp api={api} />;
