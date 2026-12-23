# Chango — Le Rituel des 3 Cases

Jeu de puzzle mobile-first PWA, sans build, sans compte, tout en local.

## Comment lancer en local

```powershell
# Depuis la racine du projet
.\server.ps1
```

Puis ouvrir `http://localhost:8123` dans le navigateur. Sur téléphone, utiliser l'adresse IP de l'ordinateur.

## Installation PWA

- **Android (Chrome) :** menu ⋮ → "Installer l'application" ou "Ajouter à l'écran d'accueil".
- **iOS (Safari) :** Partager → "Sur l'écran d'accueil".

Une fois installé, Chango fonctionne hors-ligne grâce au service worker.

## Structure

```
chango/
├── index.html              # HTML unique (tous les écrans)
├── manifest.webmanifest    # Manifeste PWA
├── sw.js                   # Service worker (cache hors-ligne)
├── styles.css              # Toutes les styles
├── server.ps1              # Serveur HTTP local (PowerShell)
├── src/
│   ├── main.js             # Chef d'orchestre UI + navigation
│   ├── game.js             # Plateau, combos, pouvoirs, fin de partie
│   ├── engine.js           # Logique pure du plateau (groupes, gravité, mélange)
│   ├── config.js           # Équilibrage, difficultés, raretés, pouvoirs
│   ├── storage.js          # localStorage (records, réglages)
│   ├── audio.js            # SFX synthétisés Web Audio
│   ├── fx.js               # Particules canvas
│   ├── mascot.js           # SVG de Chango le singe
│   ├── powers.js           # Icônes SVG des pouvoirs
│   └── fruits.js           # Définitions des 6 fruits (SVG)
└── assets/
    ├── fonts/              # Fredoka, Nunito (woff2)
    └── icons/              # Icônes PWA générées
```

## Contrôles

- Choisis la difficulté sur l'accueil.
- Clique sur 3 cases dans le rituel pour révéler tes pouvoirs.
- Tape un groupe de 2 fruits identiques ou plus pour le faire disparaître.
- Utilise les pouvoirs en bas de l'écran quand ils sont armés.
- Atteins l'objectif avant d'épuiser tes coups.

## Licence

MVP — usage personnel / démo.
