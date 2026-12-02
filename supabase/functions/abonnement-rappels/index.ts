// Auror-Agenda · enregistre ou supprime l'abonnement d'un téléphone et ses heures de rappel.
// Appelée par l'appli. Réglage Supabase : « Verify JWT » désactivé (l'appli peut être utilisée sans compte).
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const KINDS = ['matin', 'mimatin', 'miaprem', 'soir', 'semaine'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info'
};
const reply = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST' && req.method !== 'DELETE') return reply({ error: 'method' }, 405);
  let b: any;
  try { b = await req.json(); } catch { return reply({ error: 'json' }, 400); }

  const endpoint = req.method === 'DELETE' ? b?.endpoint : b?.subscription?.endpoint;
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 1000) return reply({ error: 'endpoint' }, 400);

  if (req.method === 'DELETE') {
    const { error } = await db.from('push_subs').delete().eq('endpoint', endpoint);
    return error ? reply({ error: 'db' }, 500) : reply({ ok: true });
  }

  const keys = b.subscription?.keys;
  if (typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string' || keys.p256dh.length > 200 || keys.auth.length > 100) return reply({ error: 'keys' }, 400);

  const slots = (Array.isArray(b.slots) ? b.slots : [])
    .filter((s: any) => KINDS.includes(s?.k) && Number.isInteger(s.min) && s.min >= 0 && s.min < 1440)
    .slice(0, 6)
    .map((s: any) => ({ k: s.k, min: s.min, ...(Array.isArray(s.days) ? { days: s.days.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 7) } : {}) }));

  let tz = typeof b.tz === 'string' && b.tz.length < 60 ? b.tz : 'Europe/Paris';
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { tz = 'Europe/Paris'; }

  const { error } = await db.from('push_subs').upsert(
    { endpoint, sub: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, tz, slots, updated_at: new Date().toISOString() },
    { onConflict: 'endpoint' }
  );
  return error ? reply({ error: 'db' }, 500) : reply({ ok: true });
});
