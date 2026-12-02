# Auror-Agenda · Nahara

*Le planner qui ne te juge pas.*

Auror-Agenda est le journal de planification et de vécu des accompagnements Nahara, pour entrepreneures neuroatypiques.
On prévoit sa semaine, on note comment on la vit au fil des jours, et on la relit en séance.

C'est une appli web installable (PWA) : elle s'ouvre depuis l'écran d'accueil du téléphone, en plein écran, sans passer par un store.

## Ce que fait l'appli

- **Navigation** : 4 onglets (Aujourd'hui, Planifier, Ma journée, Synthèse). L'appli s'ouvre au bon endroit : le matin s'il n'a pas été fait, le soir après l'heure choisie (rappel quotidien à ajouter au calendrier), sinon l'accueil avec le check-in en avant.
- **Accueil** : guide vers l'étape qui correspond au moment (planifier la semaine, ouvrir la journée, check-in, ma journée vécue, clore la journée, récap).
- **Mon paramétrage** (guide de personnalisation) : une question à la fois (prénom, enfants, sport, activités à horaires fixes, catégories, priorités, moments bien-être), puis une conclusion à vérifier. Garde partagée possible : semaines A et B, matins et soirs avec les enfants. Les moments fixes se posent automatiquement dans le plan chaque semaine, et ceux avec les enfants seulement les jours de garde. Raccourcis toujours visibles (accueil, Planifier, fenêtre d'un bloc) pour modifier directement ses catégories, ses moments fixes ou sa garde.
- **Planifier** : le plan seul. Blocs étiquetés par thématique, déplaçables et redimensionnables au doigt, fixes ou flexibles ; priorités de la semaine et du jour ; checklist avant de planifier. Une fois la journée commencée, son plan est figé pour comparer.
- **Mes tâches** : une liste collée d'un coup (une tâche par ligne), qui court de semaine en semaine. Toucher une tâche puis l'heure dans l'agenda la pose comme un bloc (durée et catégorie choisies à ce moment-là) ; la cocher sans la placer l'ajoute au réel avec son heure et sa durée. Une tâche marquée « pas fait » le soir repart dans la liste.
- **Agenda** : toucher un créneau vide ouvre un nouveau bloc ; appui long pour déplacer ou étirer un bloc (le défilement ne bouge rien) ; blocs simultanés côte à côte ; heures modifiables à la minute et durées en un geste (5 min à 2 h) ; glisser à gauche ou à droite pour changer de jour ou de semaine.
- **Ma journée** : le prévu et le réel côte à côte, séparés par le ruban d'énergie ; les écarts prévu → réel ; ce qui a compté, écrit en clair.
- **Check-in** : six curseurs exprimés en mots, moment fort, échanges avec quelqu'un, « mon corps en ce moment ».
- **Check-in proposé quand la journée change** : une fois la journée commencée, modifier le réel (déplacer, étirer, ajouter, supprimer un bloc, cocher une tâche) fait proposer un check-in, une fois la modification finie (15 secondes de calme), au plus une fois toutes les deux heures. Tout check-in relance ce délai. Rien pendant le bilan du soir ni après l'heure du soir. Se coupe dans les réglages.
- **Rappels sur le téléphone** (notifications) : ma matinée, mon point du soir, ma semaine, et deux check-ins en option (mi-matinée, mi-après-midi), chacun à l'heure choisie. Réglés à la fin du paramétrage ou dans les réglages. Le téléphone s'abonne, puis ses heures et son abonnement (rien du journal) sont envoyés à la fonction Supabase `abonnement-rappels` ; la tâche planifiée appelle chaque minute `envoyer-rappels`, qui envoie les rappels dus avec des textes généraux. Installation : `supabase/rappels.sql` et `supabase/functions/`. Sur iPhone, il faut d'abord installer l'appli sur l'écran d'accueil.
- **Consentement** : case obligatoire pour créer un compte (journal, y compris les informations de santé), accord demandé une fois aux comptes existants, et page « Tout savoir sur tes données » dans l'appli.
- **Flow, procrastination, bien-être** : trois boutons toujours accessibles, sur le moment ou après coup.
- **Matin · Soir** : mot d'ouverture, nuit, priorités, puis le plan se fige ; le soir, la journée en image où chaque bloc se qualifie (fait, en partie, pas fait, remplacé, vrais horaires), relance depuis le dernier check-in, priorités tenues, mot de clôture, debrief libre.
- **Synthèse** : un premier regard en quatre cartes (priorités tenues sur trois semaines, prévu → réel, bien-être, flow), puis Ma semaine jour par jour et Mon journal (tendances sur 4 ou 12 semaines : priorités, écarts de planning, ce qui a pris la place, bien-être, énergie et flow selon le moment de la journée).
- **Ma semaine** : l'histoire en mots, les chiffres clés, les rubans d'énergie et d'émotion jour par jour ; chaque jour s'ouvre dans Ma journée pour revoir le prévu et le réel. L'outil montre, il n'interprète pas.

Les données sont enregistrées **sur le téléphone**. Le compte est facultatif : une fois connectée (code à 6 chiffres reçu par e-mail, sans mot de passe), le journal entier est aussi enregistré dans son compte Supabase (région UE) à chaque modification, et repris sur un autre appareil. Si le compte et le téléphone ont chacun un journal, la cliente choisit lequel garder ; l'autre reste en copie de secours. Les réglages permettent aussi de télécharger et de restaurer une sauvegarde.

La table et ses règles d'accès sont dans `supabase/schema.sql`.

## Feuille de route

1. **Socle** (cette version) : écrans, design Nahara, installation, données locales.
2. **Comptes et données** (en cours) : Supabase (région UE), connexion par code e-mail, règles d'accès par cliente, synchronisation entre appareils. Reste : expéditeur e-mail dédié (SMTP) pour les clientes.
3. **Finitions** : écran de consentement et mentions RGPD, formulations définitives.
4. **Test réel** : une semaine en usage personnel, puis une cliente.

## Pour développer

```bash
npm install
npm run dev      # serveur local
npm run build    # version publiée, dans dist/
```

- `src/data/constants.js` : tout le vocabulaire (thématiques, curseurs et leurs mots, facteurs, activités bien-être).
- `src/data/store.js` : le modèle de données, pensé pour correspondre aux futures tables Supabase.
- `src/views/` : un fichier par écran.
- `src/styles/tokens.css` : la charte Nahara (couleurs, typographies, rayons).

## Publication

Chaque modification de la branche `main` est publiée automatiquement sur GitHub Pages par le workflow `.github/workflows/deploy.yml`.
À activer une seule fois : **Settings → Pages → Source : GitHub Actions**.
