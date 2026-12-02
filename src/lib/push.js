// Rappels sur le téléphone (notifications web).
// Ce téléphone s'abonne auprès de son service de notifications (Apple, Google, Mozilla),
// puis envoie l'abonnement et ses heures de rappel au serveur Supabase, qui envoie les rappels à l'heure dite.
// Rien du journal ne part : seulement les heures, le fuseau horaire et l'abonnement.

import { S, eveningHour } from '../data/store.js';
import { SUPABASE_URL, SUPABASE_KEY } from './cloud.js';

export const VAPID_PUBLIC = 'BORKkP6uVDveyP6reGU2MypzOEUJ-lmLelrE6ibNDrH_xBfjbfGskaq_Ppe-4GqHD8D1g9CuC1zIEd4SQsBhDv4';
const FN = SUPABASE_URL + '/functions/v1/abonnement-rappels';
const KEY = 'aurora-push-v1';

export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

// ok · install (iPhone : il faut d'abord l'écran d'accueil) · denied (bloqué dans les réglages) · none (navigateur incompatible)
export function support() {
  if (isIOS() && !isStandalone()) return 'install';
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) return 'none';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
export const isOn = () => !!stored()?.endpoint;
const forget = () => { try { localStorage.removeItem(KEY); } catch (e) { /* rien */ } };

// Les rappels activés, tels que le serveur les attend.
export function slots() {
  const r = S.reminders, out = [];
  ['matin', 'mimatin', 'miaprem'].forEach(k => { if (r[k].on) out.push({ k, min: r[k].min }); });
  if (r.soir.on) out.push({ k: 'soir', min: eveningHour() });
  if (r.semaine.on) out.push({ k: 'semaine', min: r.semaine.min, days: [r.semaine.day] });
  return out;
}

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'; } catch (e) { return 'Europe/Paris'; } };
const b64 = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function call(method, body) {
  const r = await fetch(FN, { method, headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Le serveur des rappels ne répond pas. Réessaie un peu plus tard.");
}

// À appeler directement depuis le toucher sur le bouton : le téléphone n'accepte la demande d'autorisation qu'à ce moment-là.
export async function enable() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
  await call('POST', { subscription: sub.toJSON(), tz: tz(), slots: slots() });
  try { localStorage.setItem(KEY, JSON.stringify({ endpoint: sub.endpoint, at: new Date().toISOString() })); } catch (e) { /* rien */ }
  return 'granted';
}

export async function disable() {
  let sub = null;
  try { sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); } catch (e) { /* rien */ }
  const ep = sub?.endpoint || stored()?.endpoint;
  if (ep) await call('DELETE', { endpoint: ep }).catch(() => {});
  if (sub) await sub.unsubscribe().catch(() => {});
  forget();
}

// Envoie les heures à jour (après un changement, et à chaque ouverture) ; nettoie si l'autorisation a été retirée.
let timer = null;
export function refresh(delay = 1500) {
  if (!isOn() || support() !== 'ok') return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      if (Notification.permission !== 'granted') { forget(); return; }
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (!sub) { forget(); return; }
      await call('POST', { subscription: sub.toJSON(), tz: tz(), slots: slots() });
    } catch (e) { /* hors ligne : on réessaiera à la prochaine ouverture */ }
  }, delay);
}
