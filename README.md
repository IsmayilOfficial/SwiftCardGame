# SwiftCardGame

A polished, responsive War-inspired card game built with React 19, TypeScript, and Vite.

## Play

- Deal cards to reveal a random rank for you and the CPU.
- The higher card wins the round and earns one point.
- A tie triggers a **War**: each side burns three hidden draws, then reveals a new face-up card. The process repeats if the showdown is tied.
- First to **10 points** wins the match.
- Press **Space** to deal the next round (or start a new match after a win).
- Use the reset button at any time to start over.

> This is a quick-play War-inspired duel with random draws, rather than a finite 52-card deck simulation.

## Features

- Responsive dark-felt table design with gold accents.
- Animated card reveals and winner highlighting.
- Live scoreboard, round counter, and recent-round history.
- Optional sound cues (off by default).
- Career stats saved locally in your browser.
- Keyboard support, accessible labels, and reduced-motion support.
- No account, backend, or external game service required.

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
- Tailwind CSS 4 (CSS entry point)
