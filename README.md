# MathsVX — PWA d'automatismes de mathématiques (collège)

PWA d'entraînement aux **automatismes** de mathématiques (questions flash du
Brevet), conçue **local-first** : elle fonctionne à 100 % en mode avion et
dans une classe de 30 élèves sur un Wi-Fi saturé. Premier module livré :
**3e — Automatismes DNB session 2026**.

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

## Architecture local-first & synchronisation idempotente

1. **Écriture locale immédiate** : chaque validation d'exercice ajoute un
   événement **immuable** (`ExerciseAttemptEvent`) dans IndexedDB via
   `db.add` (une collision d'id lève une erreur : l'append-only est garanti
   par le moteur de stockage). Aucun score n'est jamais écrasé — le score
   est **dérivé** par un reducer pur (`reduceStats`), identique côté serveur.
2. **Sync à deux étages** :
   - *Fenêtre* (`syncEngine.ts`) : POST opportuniste du batch non synchronisé
     (`online`, `visibilitychange`, après chaque exercice).
   - *Service worker* (`sw.ts`) : les POST échoués vers `/api/sync/events`
     sont capturés par `BackgroundSyncPlugin` (NetworkOnly) et rejoués au
     retour du réseau, **même onglet fermé** (rétention 7 jours).
3. **Idempotence** : chaque événement porte un UUID ; le serveur dédoublonne
   sur `event.id`. Un batch livré deux fois est un no-op — impossible de
   corrompre un total.
4. **Anti-éviction iOS** : `navigator.storage.persist()` est demandé à la fin
   de l'onboarding (premier signal d'engagement utilisateur).

## RGPD

Aucune DCP, structurellement : pas de champ nom/email, pas de fournisseur
d'auth. Identité = UUID local + pseudonyme aléatoire. Rattachement classe =
code opaque scanné par QR code (`?classe=3EME2-2026`), retiré de l'URL dès
interception. Le suivi professeur repose sur le couple (code classe, pseudo).

## Ergonomie mobile

- Saisie : `type="text"` + `inputmode="numeric"` (entiers) ou
  `inputmode="decimal"` (décimaux/relatifs) — jamais de clavier texte ni de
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

## Suivi professeur par QR code (sans serveur)

Chaque professeur gère ses classes sur son propre appareil :

- **Élève** (`/partage`) : écran « Montrer mes résultats » — QR code généré
  localement contenant un instantané des stats agrégées (pseudonyme, code
  classe, compteurs par typologie ; aucune DCP). Format `MVX1:` versionné
  et validé (`core/types/teacher.ts`).
- **Professeur** (`/prof`) : scanner caméra (jsQR, offline, tous
  navigateurs) + tableau de bord par classe (taux de réussite, point
  faible par élève) + export CSV pour le carnet de notes. Un re-scan
  remplace l'instantané précédent (les stats élève étant cumulatives, le
  scan est idempotent par nature). Chunk lazy : le code prof n'est jamais
  téléchargé par un élève.

## Feuille de route

- **Backend d'ingestion** (`POST /api/sync/events`, dédoublonnage sur
  `event.id` + reducer identique au client) : optionnel — utile si l'on
  veut un jour un suivi longitudinal centralisé ; la file Background Sync
  côté client est déjà en place et pointe dessus.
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
