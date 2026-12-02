// Proposer un check-in quand la journée vécue change.
// Le panneau attend que la modification soit finie (15 secondes sans nouveau geste, fenêtre fermée),
// et la règle des deux heures est dans nudgeDue (store.js).

import { app, go } from '../app.js';
import { save, nudgeDue, nudgeTouch } from '../data/store.js';
import { today } from '../lib/time.js';
import { $, openSheet, closeSheet } from '../lib/ui.js';
import { newDraft } from './checkin.js';

const CALM = 15000;
let timer = null;

// Appelée après chaque modification du réel (pas pendant le bilan du soir, ni au moment où le plan se fige).
export function noteRealEdit(date) {
  if (date !== today() || app.tab === 'rituels') return;
  clearTimeout(timer);
  timer = setTimeout(maybePropose, CALM);
}

function maybePropose() {
  timer = null;
  if (document.hidden || ['checkin', 'rituels', 'guide'].includes(app.tab)) return;
  // Une fenêtre est ouverte : elle est sans doute en train de modifier autre chose, on attend encore
  if (!$('sheetWrap').hidden) { timer = setTimeout(maybePropose, CALM); return; }
  if (!nudgeDue()) return;
  nudgeTouch();
  save();
  openSheet(`<h4>Ta journée a bougé</h4>
    <p class="lead" style="margin:0">Tu veux faire un petit check-in ? Deux minutes, pour noter où tu en es.</p>
    <button class="btn" type="button" id="nYes">Oui, deux minutes</button>
    <button class="btn ghost" type="button" id="nNo">Pas maintenant</button>
    <p class="lead" style="margin:0;font-size:12px;text-align:center">Au plus une fois toutes les deux heures. Tu peux couper ces propositions dans les réglages.</p>`, sh => {
    sh.querySelector('#nYes').onclick = () => { closeSheet(); go('checkin', { draft: newDraft() }); };
    sh.querySelector('#nNo').onclick = closeSheet;
  });
}

// Si elle quitte l'appli avant la fin du délai, on laisse tomber : pas de panneau en retard au retour.
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); timer = null; } });
