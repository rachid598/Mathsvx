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

## Les 5 typologies (DNB session 2026)

Épreuve : 20 min, 6 points, sans calculatrice. Générateurs seedés — le couple
`(exoId, seed)` du log permet de re-générer exactement la question vue.

| exoId | Typologie |
|---|---|
| `3e.ecriture-scientifique` | Écriture scientifique (mantisse + exposant) |
| `3e.calcul-fractions` | Somme/produit de fractions, forme irréductible |
| `3e.pourcentages` | Appliquer un %, évolutions, taux d'évolution |
| `3e.puissances` | Puissances de 10, exposants relatifs |
| `3e.equations-flash` | Équations du 1er degré à résolution mentale |

## Développement

```bash
npm install
npm run dev        # dev server (sans SW)
npm run build      # tsc -b + vite build + génération sw.js (précache)
npm run preview    # sert dist/ — tester le mode offline ici
```
