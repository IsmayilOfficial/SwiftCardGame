# SwiftCardGame

A premium, responsive War card game built with React 19, TypeScript, and Vite.

## Game modes

### Classic War
A standard 52-card deck is shuffled and split evenly between you and the CPU. Each turn, both players reveal the top card. The higher rank wins the battle pile, which is placed at the bottom of the winner's deck. The match ends when one player runs out of cards.

### Quick Match
Play from the same shuffled 52-card deck, but cards in each battle are discarded. The first player to 10 points wins. If a deck runs out first, the current score decides the match.

## War intensity

When ranks tie, each player burns a selected number of face-down cards and then reveals another face-up card:
- **Casual:** 1 face-down card.
- **Standard:** 3 face-down cards.
- **Brutal:** 5 face-down cards.

If a player cannot complete a War showdown, the other player wins the battle. If neither can continue, the match is a draw.

## Phase 4 polish

- Card flip, deal, and winner-highlight animations.
- Victory, defeat, and draw presentation.
- Optional synthesized sound cues (off by default).
- Selectable player avatars and three table themes.
- Installable Progressive Web App with a service worker and offline app shell.
- Career record saved locally in your browser.
- Keyboard support, responsive layout, and reduced-motion support.

## Install

Open the game over HTTPS in a supported browser. When the browser makes installation available, use the **Install** action in the game header or the browser's own install control. The service worker caches the app shell and same-origin game assets for repeat/offline visits after they have been loaded once.

## Development

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run build
```

## Tech stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- Web App Manifest + Service Worker
