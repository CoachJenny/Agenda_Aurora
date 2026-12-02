// Point d'entrée : styles, navigation entre les onglets, service worker.

// Polices intégrées à l'appli (plus d'appel à Google Fonts à chaque ouverture)
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-600.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import '@fontsource/playfair-display/latin-500-italic.css';
import './styles/tokens.css';
import './styles/app.css';
import { registerSW } from 'virtual:pwa-register';

import { app, setRenderer, go } from './app.js';
import { $, initSheet, initTimeFields } from './lib/ui.js';
import { longDate, today } from './lib/time.js';
import { renderAccueil, bindAccueil } from './views/accueil.js';
import { renderPlan, bindPlan } from './views/plan.js';
import { renderJournee, bindJournee } from './views/journee.js';
import { scrollToNow, drag } from './views/timeline.js';
import { renderCheckin, bindCheckin } from './views/checkin.js';
import { renderRituels, bindRituels } from './views/rituels.js';
import { renderSemaine, bindSemaine } from './views/semaine.js';
import { renderPulse, initPulses } from './views/pulses.js';
import { openSettings } from './views/reglages.js';
import { renderGuide, bindGuide } from './views/guide.js';
import { renderSynthese, bindSynthese } from './views/synthese.js';
import { renderJournal, bindJournal } from './views/journal.js';
import { applyRecurring, landing } from './data/store.js';
import { initCloud } from './lib/cloud.js';
import { refresh as refreshReminders } from './lib/push.js';
import { mondayOf, addDays } from './lib/time.js';

const VIEWS = {
  accueil: [renderAccueil, bindAccueil],
  plan: [renderPlan, bindPlan],
  journee: [renderJournee, bindJournee],
  checkin: [renderCheckin, bindCheckin],
  rituels: [renderRituels, bindRituels],
  semaine: [renderSemaine, bindSemaine],
  synthese: [renderSynthese, bindSynthese],
  journal: [renderJournal, bindJournal],
  guide: [renderGuide, bindGuide]
};

let lastTab = null;
function render() {
  const v = $('view');
  // Moments fixes : posés dans la semaine en cours, la suivante, et celle qu'on regarde
  const mon = mondayOf(today());
  [mon, addDays(mon, 7), mondayOf(app.selDate), app.weekStart].forEach(applyRecurring);
  document.body.classList.toggle('in-guide', app.tab === 'guide');
  if (app.tab !== 'plan' && app.tab !== 'journee') app.placing = null;
  const [draw, bind] = VIEWS[app.tab] || VIEWS.accueil;
  v.innerHTML = draw();
  bind(v);
  const navTab = { checkin: 'accueil', rituels: 'accueil', guide: 'accueil', semaine: 'synthese', journal: 'synthese' }[app.tab] || app.tab;
  document.querySelectorAll('nav.tabs [data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === navTab));
  $('today').textContent = longDate(today());
  renderPulse();
  if ((app.tab === 'plan' || app.tab === 'journee') && lastTab !== app.tab) scrollToNow();
  lastTab = app.tab;
}
setRenderer(render);

// Glisser vers la gauche ou la droite : jour (ou semaine) suivant ou précédent, dans Planifier et Ma journée.
let sw = null;
$('view').addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || (app.tab !== 'plan' && app.tab !== 'journee')) { sw = null; return; }
  if (e.target.closest('input,textarea,select,.seg,.tasks')) { sw = null; return; }
  sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
}, { passive: true });
$('view').addEventListener('touchend', e => {
  if (!sw || drag.active) { sw = null; return; }
  const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, quick = Date.now() - sw.t < 700;
  sw = null;
  if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
  const dir = dx < 0 ? 1 : -1;
  if (app.tab === 'plan' && app.planMode === 'semaine') app.weekStart = addDays(app.weekStart, 7 * dir);
  else app.selDate = addDays(app.selDate, dir);
  render();
  const v = $('view');
  v.classList.remove('slide-l', 'slide-r'); void v.offsetWidth; v.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
}, { passive: true });

document.querySelectorAll('nav.tabs [data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
$('home').onclick = e => { e.preventDefault(); go('accueil'); };
$('settings').onclick = openSettings;
initSheet();
initTimeFields();
initPulses();

// Ouverture guidée : le matin s'il n'a pas été fait, le soir après l'heure choisie, sinon l'accueil (check-in en avant).
function openAtRightPlace() {
  const where = landing();
  if (where === 'matin') Object.assign(app, { tab: 'rituels', ritMode: 'matin' });
  else if (where === 'soir') Object.assign(app, { tab: 'rituels', ritMode: 'soir' });
  else app.tab = 'accueil';
  render();
  window.scrollTo(0, 0);
}
openAtRightPlace();
// Compte : si la cliente est connectée, on reprend la dernière version de son journal puis on rafraîchit.
initCloud();
// Rappels : on renvoie les heures et le fuseau horaire à jour au serveur (et on nettoie si l'autorisation a été retirée).
refreshReminders(4000);

// Quand on revient après un moment (ou un autre jour), on rouvre au bon endroit ; sinon on rafraîchit simplement.
let hiddenAt = 0, hiddenDay = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); hiddenDay = today(); return; }
  const away = Date.now() - hiddenAt > 20 * 60 * 1000 || hiddenDay !== today();
  if (away && app.tab !== 'guide' && $('sheetWrap').hidden) openAtRightPlace();
  else render();
});

registerSW({ immediate: true });
