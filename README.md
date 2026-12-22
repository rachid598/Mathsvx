# MathsVX · 0.2.0

[Ouvrir MathsVX](https://rachid598.github.io/Mathsvx/) · [Essayer le défi](https://rachid598.github.io/Mathsvx/3e/defi/) · [Mode professeur](https://rachid598.github.io/Mathsvx/prof/)

Application d’entraînement aux automatismes de mathématiques de 3ᵉ. Après
un premier chargement et la mise en cache des ressources, les exercices
et les bilans sont disponibles hors connexion.

## Nouveautés de la version 0.2.0

- **Mon défi en 6 questions** reprend deux erreurs du profil dans la classe
  active, puis propose deux variantes et deux thèmes peu travaillés.
  Si l’historique est insuffisant, des questions d’échauffement complètent
  la première étape. Les réponses aux défis guident les prochains tirages
  et restent séparées des statistiques d’entraînement et du QR.
- **Entraînement libre** en séries de dix thèmes distincts. Deux séries
  complètes successives couvrent les 17 thèmes du programme.
- **Épreuve blanche** avec reprise automatique des réponses validées et de
  la question en cours. Les vingt minutes s’écoulent même si l’onglet est fermé.
  Toute reprise après l’échéance affiche le bilan.
- Les saisies invalides restent visibles et sont expliquées. Les petites
  valeurs à convertir en écriture scientifique restent en notation décimale
  dans les énoncés affichés et lus.
- Le QR est limité à la classe active. Le tableau professeur conserve le
  bilan le plus récent, y compris si un QR plus ancien est scanné ensuite.

## Conservation des données

La mise à jour de la base IndexedDB `mathsvx-db` vers la version 3 ajoute
les espaces de stockage `rotations`, `exams` et `challenges`. Les profils,
réglages, tentatives et bilans scannés existants sont conservés sans
réécriture. Les essais sans classe restent visibles dans le bilan personnel.
Les QR au format `MVX1:` restent lisibles. Un ancien QR déjà agrégé ne
permet pas de reconstituer la classe de chaque réponse. Regénérer le QR
depuis le profil d’origine pour obtenir le détail de la classe active.

Les données sont locales au navigateur et à l’origine du site. Une installation
sur un autre domaine ne récupère pas automatiquement les données du précédent.
Fermer les autres onglets de l’ancienne version si la mise à jour est en attente.

## Stack

- **React 19 + Vite + TypeScript strict** (`noUncheckedIndexedAccess` inclus)
- **Tailwind CSS v4** (configuration CSS native via `@theme`, pas de `tailwind.config.js`) + composants style shadcn/ui (Radix)
- **KaTeX** pour le rendu mathématique (synchrone, offline ; polices précachées)
- **Serwist** (service worker) : précache + Background Sync API
- **IndexedDB** (`idb`) + **Zustand** pour l'état réactif

## Arborescence

```
├── serwist.config.ts            # Config SW build-time (précache, injection manifeste)
├── vite.config.ts               # Vite + React + Tailwind v4 + plugin Serwist
├── public/
│   ├── manifest.webmanifest     # PWA installable (standalone, icônes maskable)
│   └── icons/
└── src/
    ├── main.tsx                 # Bootstrap + enregistrement du SW + moteur de sync
    ├── App.tsx                  # Routeur : React.lazy PAR NIVEAU (code-splitting)
    ├── sw.ts                    # Service worker : stratégies runtime + BackgroundSyncQueue
    ├── core/                    # ← moteur local-first, ZÉRO dépendance UI
    │   ├── types/
    │   │   ├── events.ts        # Schéma Event Sourcing (log append-only immuable)
    │   │   └── profile.ts       # Profil 100 % anonyme (UUID + pseudonyme)
    │   ├── store/
    │   │   ├── db.ts            # IndexedDB + navigator.storage.persist()
    │   │   ├── eventLog.ts      # appendEvent / reduceStats (reducer pur)
    │   │   └── profileRepo.ts
    │   ├── sync/
    │   │   ├── constants.ts     # Endpoint + nom de file partagés avec le SW
    │   │   └── syncEngine.ts    # Outbox opportuniste (online/visibilitychange)
    │   ├── onboarding/
    │   │   ├── pseudonym.ts     # "Mathematician_Fox_42"
    │   │   └── deepLink.ts      # Interception ?classe=3EME2-2026 (QR code)
    │   └── speech/speak.ts      # Web Speech API (lecture d'énoncé, fr-FR)
    ├── state/                   # Stores Zustand (profil, accessibilité)
    ├── components/
    │   ├── MathText.tsx         # Rendu KaTeX (+ MathML pour lecteurs d'écran)
    │   ├── NumericInput.tsx     # type="text" + inputmode numeric/decimal STRICT
    │   ├── InstallPrompt.tsx    # "Ajouter à l'écran d'accueil" (A2HS + iOS)
    │   └── ui/                  # Primitives shadcn-style (button, card, switch)
    ├── pages/                   # Onboarding + accueil (bundle initial)
    └── levels/                  # ← UN CHUNK PAR NIVEAU (import() dynamique)
        ├── registry.ts
        ├── sixieme/ cinquieme/ quatrieme/   # Placeholders (chunks séparés)
        └── troisieme/
            ├── index.tsx        # Routes du niveau
            └── automatismes/
                ├── AutomatismesModule.tsx   # Session de 10 questions flash
                ├── components/ExerciseCard.tsx
                └── engine/      # Moteur génératif PUR (testable, seedé)
                    ├── types.ts             # Contrat ExerciseGenerator
                    ├── registry.ts          # buildSession / replayExercise
                    ├── mathUtils.ts
                    └── generators/          # Les 5 typologies DNB 2026
                        ├── ecritureScientifique.ts
                        ├── fractions.ts
                        ├── pourcentages.ts
                        ├── puissances.ts
                        └── equations.ts
```

## Stockage local et synchronisation facultative

Les réponses d’entraînement et d’épreuve sont conservées dans le journal
`events`. Seul le champ `syncedAt` peut être renseigné après enregistrement.
L’épreuve écrit la réponse et l’avancement dans une seule transaction.

La publication GitHub Pages fonctionne sans serveur de collecte. Pour une
installation dotée d’un serveur sur la même origine, définir par exemple
`VITE_SYNC_ENDPOINT=/api/sync/events` avant la compilation. Le client envoie
des lots de 100 événements au maximum. Le serveur doit dédupliquer par
`event.id` puis renvoyer en HTTP 200 du JSON de la forme
`{"acceptedIds":["id-1","id-2"]}`, y compris pour les identifiants déjà
enregistrés. Seuls les identifiants du lot ainsi confirmés sont acquittés.
Les erreurs, les réponses HTML et les confirmations incomplètes laissent
les autres tentatives en attente. Le service worker peut rejouer un envoi
réseau interrompu lorsque la collecte est configurée.

## RGPD

Aucune DCP, structurellement : pas de champ nom/email, pas de fournisseur
d'auth. Identité = UUID local + pseudonyme aléatoire. Rattachement classe =
code opaque scanné par QR code (`?classe=3EME2-2026`), retiré de l'URL dès
interception. Le suivi professeur repose sur le couple (code classe, pseudo).

## Ergonomie mobile

- Saisie : `type="text"` + `inputmode="numeric"` (entiers) ou
  `inputmode="decimal"` (décimaux) — jamais de clavier texte ni de
  flèches de `type="number"`. Signe saisi via bouton ± (les pavés iOS/Android
  n'exposent pas la touche moins).
- Accessibilité : commutateur police dyslexie (attribut `data-a11y-font` sur
  `<html>`), lecture audio des énoncés par `window.speechSynthesis` (zéro
  fichier audio), MathML émis par KaTeX pour les lecteurs d'écran.

## Les typologies (calibrées sur le corpus réel DNB 2026)

17 générateurs seedés, calibrés sur les 63 questions des 7 sujets 2026
(cf. `docs/recherche-automatismes-dnb-2026.md`) et complétés par les items
du carnet d'automatismes officiel (liste indicative Éduscol). Le couple
`(exoId, seed)` du log permet de re-générer exactement la question vue.
Deux modes de réponse comme à l'épreuve : saisie libre (inputmode strict)
et QCM à 4 propositions dont les distracteurs encodent les erreurs types.

| exoId | Typologie | Barème épreuve |
|---|---|---|
| `3e.statistiques` | Médiane / moyenne d'une petite série | 0,5 pt |
| `3e.probabilites` | Équiprobabilité (saisie fraction ou QCM) | 0,5 pt |
| `3e.ecriture-scientifique` | Notation scientifique (mantisse + exposant) | 0,5 pt |
| `3e.perimetres-aires-volumes` | Périmètre, aire, volume | 0,5 pt |
| `3e.arithmetique` | Critères de divisibilité, diviseurs (QCM) | 0,5 pt |
| `3e.conversions` | Durées, volumes, longueurs | 0,5 pt |
| `3e.relatifs` | Calcul avec relatifs, y compris décimaux | 0,5 pt |
| `3e.carres` | Carrés des entiers de 1 à 12 | 0,5 pt |
| `3e.fractions-decimaux` | Fraction ↔ décimal, fraction d'un nombre, % simples | 0,5 pt |
| `3e.pourcentages` | % (biaisé « réduction de 10 % », 4 sujets réels/5) | 1 pt |
| `3e.calcul-fractions` | Somme/produit de fractions, forme irréductible | 1 pt |
| `3e.equations-flash` | Équations du 1er degré | 1 pt |
| `3e.calcul-litteral` | Développer / factoriser (QCM) | 1 pt |
| `3e.trigonometrie` | Rapport du cosinus, 3e angle d'un triangle | 1 pt |
| `3e.grandeurs` | Vitesse / distance / durée | 1 pt |
| `3e.expressions` | Valeur d'une expression algébrique | 1 pt |
| `3e.puissances` | Puissances de 10 (entraînement libre seulement) | — |

**Épreuve blanche** (`/3e/epreuve`) : format exact du DNB — 9 questions
(6 × 0,5 pt + 3 × 1 pt), 20 minutes chrono, notée sur 6, aucune correction
avant la fin. **Entraînement libre** (`/3e/automatismes`) : correction
immédiate, toutes typologies.

## Tests

`npm test` — tests de propriétés du moteur : chaque générateur est rejoué
sur 500 seeds (réponse canonique acceptée par `check()`, QCM à 4
propositions uniques, fractions irréductibles, déterminisme du replay,
format d'épreuve 9 questions / 6 points).

## Mise à jour de l'application

Le SW est buildé avec `skipWaiting: false` : une nouvelle version ne
s'active JAMAIS au milieu d'une session. L'app affiche une bannière
« Mettre à jour » (`UpdateToast`), l'activation et le rechargement ne se
font que sur action de l'utilisateur.

## Suivi professeur par QR code

Ouvrir un lien comme [classe 3EA](https://rachid598.github.io/Mathsvx/?classe=3EA)
sur le navigateur de l’élève. « Montrer mes résultats » présente uniquement les
tentatives de cette classe. Sans classe active, seuls les essais sans classe
sont partagés. Le professeur peut scanner ce QR et exporter sa classe en CSV.
Un doublon ne change rien. Si deux bilans de même date diffèrent, le professeur
choisit lequel conserver.

## GitHub Pages

Exécuter `npm ci`, `npm test` puis `npm run build:pages`. Publier le contenu de
`dist/`, y compris `.nojekyll`, à la racine de la branche `gh-pages`.
Le script prépare les entrées HTML des routes pour les liens directs et
les rechargements sous `/Mathsvx/`. Le manifeste et le service worker sont
limités à ce chemin. Pour une installation à la racine, utiliser `npm run build`
et rediriger les routes de l’application vers `index.html`.

## Feuille de route

- Générateurs à support visuel (lecture graphique, repérage) : 3 questions
  sur 63 dans le corpus, nécessite un générateur SVG.
- Ouverture des niveaux 6e/5e/4e (chunks déjà séparés).

## Développement

```bash
npm install
npm run dev        # dev server (sans SW)
npm run build      # tsc -b + vite build + génération sw.js (précache)
npm run preview    # sert dist/ — tester le mode offline ici
```
