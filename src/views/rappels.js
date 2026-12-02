// « Tes rappels » : choisir ses rappels et leurs heures, puis les activer sur ce téléphone.
// Utilisé à la fin du paramétrage (étape du point du soir) et depuis les réglages.

import { S, save, eveningHour } from '../data/store.js';
import { toast, timeField, onTime, openSheet, closeSheet, download, eveningIcs } from '../lib/ui.js';
import * as push from '../lib/push.js';
import { openDataInfo } from './donnees.js';

const ROWS = [
  { k: 'matin', label: 'Ma matinée' },
  { k: 'soir', label: 'Mon point du soir' },
  { k: 'semaine', label: 'Ma semaine, le dimanche' }
];
const OPTIONAL = [
  { k: 'mimatin', label: 'Mi-matinée' },
  { k: 'miaprem', label: 'Mi-après-midi' }
];

// inGuide : l'heure du soir se règle juste au-dessus, dans le paramétrage ; ici elle est seulement rappelée.
function rowHTML({ k, label }, inGuide) {
  const r = S.reminders[k];
  const time = k === 'soir'
    ? (inGuide ? `<span class="lead" style="margin:0;font-size:13px">à l'heure du soir</span>` : timeField('rt-soir', eveningHour(), 17 * 60, 23 * 60))
    : timeField('rt-' + k, r.min, 5 * 60, 23 * 60);
  return `<div class="trow" style="padding:8px 0;border-bottom:1px solid var(--line)">
    <label class="row" style="flex:1;gap:10px;flex-wrap:nowrap;min-width:0"><input type="checkbox" data-ron="${k}" ${r.on ? 'checked' : ''}><span>${label}</span></label>
    <div style="width:120px;flex:none">${time}</div></div>`;
}

function actionHTML() {
  if (push.isOn()) {
    return `<p class="lead" style="margin:0;color:var(--turq)">✓ Rappels activés sur ce téléphone.</p>
      <div><button class="link" type="button" id="rOff">Couper les rappels sur ce téléphone</button></div>`;
  }
  const st = push.support();
  if (st === 'install') {
    return `<b style="font-weight:600">D'abord, installe Auror-Agenda</b>
      <p class="lead" style="margin:0">Sur iPhone, les rappels ne marchent que depuis l'appli installée. Dans Safari, touche le bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite Auror-Agenda depuis son icône et reviens ici pour activer tes rappels.</p>`;
  }
  if (st === 'denied') {
    return `<b style="font-weight:600">Les notifications sont bloquées</b>
      <p class="lead" style="margin:0">Tu les avais refusées pour Auror-Agenda. Pour les réactiver : Réglages du téléphone → Notifications → Auror-Agenda. Reviens ensuite ici.</p>`;
  }
  if (st === 'none') {
    return `<p class="lead" style="margin:0">Ce navigateur ne permet pas les rappels. Tu peux quand même ajouter le rappel du soir à ton calendrier, ci-dessous.</p>`;
  }
  return `<p class="lead" style="margin:0;font-size:13px">En activant, tes heures de rappel et l'adresse de notification de ce téléphone sont enregistrées chez Supabase, à Paris. Rien de ton journal n'y part. <button class="link" type="button" data-info>Tout savoir sur tes données</button></p>
    <button class="btn" type="button" id="rOn">Activer mes rappels</button>`;
}

export function remindersHTML({ inGuide = false } = {}) {
  return `<div id="rappels">
    <div class="stack" style="gap:0">${ROWS.map(r => rowHTML(r, inGuide)).join('')}</div>
    <div style="margin-top:12px"><b style="font-weight:600;font-size:14px">Petits check-ins dans la journée</b>
      <p class="lead" style="margin:0;font-size:13px">En option, si ça t'aide.</p>
      <div class="stack" style="gap:0">${OPTIONAL.map(r => rowHTML(r, inGuide)).join('')}</div></div>
    <div class="card stack" style="margin-top:14px" id="rAct">${actionHTML()}</div>
    <div style="margin-top:8px"><button class="link" type="button" id="rIcs" style="font-size:13px">Préférer un rappel du soir dans mon calendrier</button></div>
  </div>`;
}

// getEvening : l'heure du soir en cours de réglage (le paramétrage la garde en brouillon jusqu'à la validation).
export function bindReminders(root, { getEvening = eveningHour, redraw } = {}) {
  const zone = root.querySelector('#rappels');
  if (!zone) return;
  const q = s => zone.querySelector(s);
  const again = () => { const act = q('#rAct'); act.innerHTML = actionHTML(); bindAction(); };
  zone.querySelectorAll('[data-ron]').forEach(c => c.onchange = () => { S.reminders[c.dataset.ron].on = c.checked; save(); push.refresh(); });
  ['matin', 'mimatin', 'miaprem', 'semaine'].forEach(k => onTime(zone, 'rt-' + k, m => { S.reminders[k].min = m; save(); push.refresh(); }));
  onTime(zone, 'rt-soir', m => { S.profile.eveningHour = m; save(); push.refresh(); });
  q('#rIcs').onclick = () => {
    download('auror-agenda-point-du-soir.ics', eveningIcs(getEvening(), location.href.split('#')[0]), 'text/calendar');
    toast("Ouvre le fichier pour l'ajouter à ton calendrier");
  };
  function bindAction() {
    q('[data-info]')?.addEventListener('click', () => openDataInfo(redraw));
    const on = q('#rOn');
    on && (on.onclick = async () => {
      on.disabled = true; on.textContent = 'Un instant…';
      try {
        const res = await push.enable();
        if (res === 'granted') { S.consent.rappels = new Date().toISOString(); save(); toast('Rappels activés'); }
        else toast('Pas de souci, tu pourras les activer plus tard');
      } catch (e) { toast(e.message || "L'activation n'a pas abouti, réessaie"); }
      again();
    });
    const off = q('#rOff');
    off && (off.onclick = async () => { off.disabled = true; await push.disable(); toast('Rappels coupés sur ce téléphone'); again(); });
  }
  bindAction();
}

// Depuis les réglages ou l'accueil.
export function openReminders() {
  const draw = () => openSheet(`<h4>Tes rappels</h4>
    <p class="lead" style="margin:0">Des petits signaux doux pour t'accompagner. Rien d'obligatoire : décoche ce qui ne t'aide pas.</p>
    ${remindersHTML()}
    <button class="btn ghost small" type="button" id="rClose">Fermer</button>`, sh => {
    bindReminders(sh, { redraw: draw });
    sh.querySelector('#rClose').onclick = closeSheet;
  });
  draw();
}
