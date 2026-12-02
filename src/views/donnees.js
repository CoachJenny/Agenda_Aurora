// « Tout savoir sur tes données » : la page d'information RGPD, lisible dans l'appli.
// Texte repris du document relu ; à garder identique à la version validée.

import { openSheet, closeSheet } from '../lib/ui.js';

const MAIL = 'jennifer.perrault@nahara-consulting.com';
const sec = (title, body) => `<div class="card stack"><b style="font-weight:600">${title}</b>${body}</div>`;
const p = t => `<p class="lead" style="margin:0">${t}</p>`;
const ul = items => `<ul class="lead" style="margin:0;padding-left:18px">${items.map(i => `<li style="margin:4px 0">${i}</li>`).join('')}</ul>`;

export function dataInfoHTML() {
  return `<h4>Tout savoir sur tes données</h4>
  ${sec('En bref', p("Ton journal t'appartient. Sans compte, il ne quitte jamais ton téléphone. Avec un compte, il est enregistré à Paris et lisible par toi seule depuis l'appli.") + ul([
    "Ce que tu notes peut toucher à ta santé (énergie, émotions, corps). C'est pourquoi le compte demande ton accord explicite.",
    'Jenny ne consulte pas ton journal. En séance, c\'est toi qui choisis ce que tu montres.',
    "Pas de publicité, pas de revente, pas d'analyse automatique de ce que tu écris.",
    'Tu peux tout télécharger ou tout effacer à tout moment, dans les réglages.'
  ]))}
  ${sec('Qui est responsable', p("Nahara Consulting, la société de Jennifer Perrault (Jenny), qui édite Auror-Agenda : SASU au capital de 1 000 €, 25 rue André Bollier, bâtiment A2, 94100 Saint-Maur-des-Fossés, RCS Créteil 984 168 047.") + p(`Contact pour tes données : <a href="mailto:${MAIL}">${MAIL}</a>`))}
  ${sec('Ce qui est enregistré', ul([
    "<b>Sans compte</b> : ton journal reste uniquement sur ton téléphone. Rien de ce que tu notes ne transite par Nahara.",
    "<b>Avec un compte</b> : ton journal entier (agenda prévu et vécu, check-ins, énergie, émotions, corps, flow, bien-être, mots, debriefs, tâches, paramétrage) et ton adresse e-mail.",
    "<b>Si tu actives les rappels</b> : tes heures de rappel, ton fuseau horaire et l'adresse de notification de ton téléphone. Rien de ton journal."
  ]))}
  ${sec('Pourquoi, et sur quelle base', p("Uniquement pour faire fonctionner l'appli pour toi, avec ton accord : garder ton journal et le retrouver sur un autre appareil (consentement explicite, articles 6.1.a et 9.2.a du RGPD, car il peut contenir des données de santé), t'envoyer ton code de connexion, t'envoyer tes rappels. Tu peux retirer ton accord à tout moment : couper les rappels, te déconnecter ou effacer ton compte."))}
  ${sec('Où sont tes données, qui y a accès', ul([
    "<b>Supabase</b> (société américaine, serveurs à Paris) : héberge les comptes, les journaux et programme les rappels.",
    "<b>Brevo</b> (France) : envoie ton code de connexion.",
    "<b>GitHub Pages</b> (États-Unis) : héberge les fichiers de l'appli et voit des données techniques comme ton adresse IP.",
    "<b>Le service de notifications de ton téléphone</b> (Apple, Google ou Mozilla) : remet tes rappels, dont le texte reste toujours général."
  ]) + p("Jenny peut techniquement lire la base de données, puisqu'elle en est l'administratrice, mais elle s'engage à ne pas consulter ton journal, sauf si tu le lui demandes."))}
  ${sec('Combien de temps', ul([
    "Tant que ton compte existe. Tout effacer le supprime aussitôt.",
    "Après 2 ans sans connexion, tu reçois un e-mail ; sans réponse sous un mois, ton compte est supprimé.",
    "Les rappels s'effacent dès que tu les coupes.",
    "Sur iPhone, retirer l'icône de l'écran d'accueil efface aussi le journal du téléphone : télécharge une sauvegarde avant."
  ]))}
  ${sec('Sécurité', p("Échanges chiffrés (HTTPS), connexion par code à usage unique, chaque journal lisible seulement par sa propriétaire. Le journal n'est pas chiffré de bout en bout : c'est pourquoi Jenny s'engage à ne pas le consulter, et les prestataires sont tenus par contrat."))}
  ${sec('Tes droits', p(`Télécharger tes données : Réglages → Télécharger une sauvegarde. Les effacer : Réglages → Tout effacer. Pour toute autre demande (limitation, opposition, question) : <a href="mailto:${MAIL}">${MAIL}</a>, réponse sous un mois. Tu peux aussi saisir la CNIL sur <a href="https://www.cnil.fr" target="_blank" rel="noopener">cnil.fr</a>.`))}
  ${sec("Ce qu'Auror-Agenda ne fait pas", p("Pas de publicité, aucune donnée vendue, pas d'intelligence artificielle ni d'analyse de ce que tu écris, pas de cookies publicitaires ni de mesure d'audience."))}`;
}

// back : pour revenir à l'écran d'où l'on vient (une seule feuille s'affiche à la fois).
export function openDataInfo(back) {
  openSheet(`${dataInfoHTML()}<button class="btn ghost small" type="button" id="diBack">${back ? 'Retour' : 'Fermer'}</button>`, sh => {
    sh.querySelector('#diBack').onclick = () => (back ? back() : closeSheet());
  });
}
