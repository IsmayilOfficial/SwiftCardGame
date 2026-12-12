# SwiftCardGame

A polished, responsive War card game built with React 19, TypeScript, and Vite.

## Game modes

### Classic War
A standard 52-card deck is shuffled and split evenly between you and the CPU. Each turn, both players reveal the top card. The higher rank wins the battle pile, which is placed at the bottom of the winner's deck. The match ends when one player runs out of cards.

### Quick Match
Play from the same shuffled 52-card deck, but cards in each battle are discarded. The first player to 10 points wins. If a deck runs out first, the current score decides the match.

## War intensity

When ranks tie, each player burns a selected number of face-down cards and then reveals another face-up card:
- **Casual:** 1 face-down card.
- **Standard:** 3 face-down cards (traditional War).
- **Brutal:** 5 face-down cards.

If a player cannot complete a War showdown, the other player wins the battle. If neither can continue, the match is a draw.

## Features

- Full 52-card deck with four suits and a randomized shuffle.
- Classic War and Quick Match game modes.
- Selectable War intensity.
- Card counts, round history, and match result screen.
- Optional sound cues.
- Career record saved locally in your browser.
- Keyboard support, responsive layout, and reduced-motion support.
- No account or backend required.

> War is fundamentally a game of chance: both players follow the same rules and neither makes strategic choices, so this version offers rule intensity rather than a misleading CPU skill setting.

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
