// Auror-Agenda · envoie les rappels qui sont à l'heure. Appelée chaque minute par la tâche planifiée (rappels.sql).
// Sans risque si quelqu'un d'autre l'appelle : elle n'envoie que les rappels dus, une seule fois par jour chacun.
// Réglage Supabase : « Verify JWT » désactivé. Secrets : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:jennifer.perrault@nahara-consulting.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

// Toujours des textes généraux : jamais rien du journal (ils s'affichent sur l'écran verrouillé).
const TEXTS: Record<string, [string, string][]> = {
  matin: [
    ["Ta matinée t'attend", 'Si tu veux, on regarde ensemble ce qui compte aujourd\'hui.'],
    ['Bonjour', 'Une chose importante aujourd\'hui ? Juste une, ça suffit.'],
    ['Nouvelle journée', 'Pose ton intention du jour, en deux minutes.']
  ],
  mimatin: [
    ['Petite pause', 'Comment va ton énergie, là, maintenant ?'],
    ['Check-in express', 'Dix secondes pour sentir où tu en es.'],
    ['Où en es-tu ?', 'Rien à rattraper. Juste un point d\'étape.']
  ],
  miaprem: [
    ["Point de l'après-midi", 'Ton énergie a peut-être changé depuis ce matin. On regarde ?'],
    ['Respire un coup', "Qu'est-ce qui t'aiderait pour la fin de journée ?"],
    ['Check-in express', 'Comment tu te sens, tête et corps ?']
  ],
  soir: [
    ['Ton point du soir', 'Deux minutes pour noter comment tu as vécu ta journée.'],
    ['Fin de journée', "Qu'est-ce que tu retiens d'aujourd'hui ? Même un petit truc."],
    ['Avant de poser la journée', "Une chose qui s'est bien passée ?"]
  ],
  semaine: [
    ['Ta semaine qui vient', 'On la pose ensemble, à ton rythme ?'],
    ['Planning de la semaine', 'Quelques minutes pour voir venir, sans tout remplir.']
  ]
};
const WINDOW = 15; // minutes de rattrapage si une minute a été manquée
const WD: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

function localNow(tz: string, now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23'
  }).formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute), wd: WD[p.weekday] };
}

Deno.serve(async () => {
  const now = new Date();
  const { data: subs, error } = await db.from('push_subs').select('endpoint, sub, tz, slots, sent');
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  let sent = 0, removed = 0;

  for (const s of subs ?? []) {
    let L;
    try { L = localNow(s.tz, now); } catch { L = localNow('Europe/Paris', now); }
    const done = { ...(s.sent ?? {}) };
    const due = (s.slots ?? []).filter((slot: any) =>
      TEXTS[slot.k] && (!slot.days || slot.days.includes(L.wd)) && L.min >= slot.min && L.min < slot.min + WINDOW && done[slot.k] !== L.date);
    if (!due.length) continue;

    // On note l'envoi d'abord : si deux appels se croisent, le rappel ne part qu'une fois.
    due.forEach((slot: any) => (done[slot.k] = L.date));
    await db.from('push_subs').update({ sent: done }).eq('endpoint', s.endpoint);

    for (const slot of due) {
      const list = TEXTS[slot.k];
      const [title, body] = list[Math.floor(Math.random() * list.length)];
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ title, body, tag: 'auror-agenda-' + slot.k }), { TTL: 3600, urgency: 'normal' });
        sent++;
      } catch (e: any) {
        // Abonnement expiré ou retiré par le téléphone : on le supprime.
        if (e?.statusCode === 404 || e?.statusCode === 410) { await db.from('push_subs').delete().eq('endpoint', s.endpoint); removed++; break; }
        console.error('envoi', slot.k, e?.statusCode, e?.body);
      }
    }
  }
  return new Response(JSON.stringify({ ok: true, sent, removed }), { headers: { 'Content-Type': 'application/json' } });
});
