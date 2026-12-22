// CSV-udgaven af /data/ai-api-prices/ (samme tal, se src/lib/prisdata.mjs).
import { prisraekker } from '../../lib/prisdata.mjs';

const felt = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function GET() {
  const raekker = prisraekker();
  const koloner = Object.keys(raekker[0]);
  const csv = [koloner.join(','), ...raekker.map((r: Record<string, unknown>) => koloner.map((k) => felt(r[k])).join(','))].join('\n') + '\n';
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
}
