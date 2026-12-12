import { useCallback, useEffect, useState, type CSSProperties } from 'react';

type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
type Card = { id: string; rank: number; suit: Suit };
type Mode = 'classic' | 'quick' | 'local';
type WarStyle = 'casual' | 'standard' | 'brutal';
type Screen = 'menu' | 'playing' | 'finished';
type Outcome = 'player' | 'cpu' | 'tie';
type TableTheme = 'emerald' | 'midnight' | 'royal';
type Avatar = '♠' | '♛' | '🦊' | '🐺' | '🦁';
type Battle = { player: Card; cpu: Card; outcome: Outcome; wars: number; round: number };
type Career = { matches: number; wins: number; losses: number; wars: number; streak: number; bestStreak: number };

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const SUIT_SYMBOL: Record<Suit, string> = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
const TARGET_SCORE = 10;
const CAREER_KEY = 'swiftcardgame-career-v3';
const AVATARS: Avatar[] = ['♠', '♛', '🦊', '🐺', '🦁'];
const THEMES: { id: TableTheme; name: string }[] = [{ id: 'emerald', name: 'Emerald' }, { id: 'midnight', name: 'Midnight' }, { id: 'royal', name: 'Royal' }];
const BURN_COUNT: Record<WarStyle, number> = { casual: 1, standard: 3, brutal: 5 };
const emptyCareer: Career = { matches: 0, wins: 0, losses: 0, wars: 0, streak: 0, bestStreak: 0 };

function shuffle<T,>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeDeck(): Card[] {
  return shuffle(SUITS.flatMap((suit) =>
    Array.from({ length: 13 }, (_, index) => ({
      id: `${suit}-${index + 2}`,
      rank: index + 2,
      suit,
    }))
  ));
}

function rankName(rank: number): string {
  if (rank === 11) return 'Jack';
  if (rank === 12) return 'Queen';
  if (rank === 13) return 'King';
  if (rank === 14) return 'Ace';
  return String(rank);
}

function loadCareer(): Career {
  try {
    const raw = window.localStorage.getItem(CAREER_KEY);
    if (!raw) return emptyCareer;
    const value = JSON.parse(raw) as Partial<Career>;
    return {
      matches: Number(value.matches) || 0,
      wins: Number(value.wins) || 0,
      losses: Number(value.losses) || 0,
      wars: Number(value.wars) || 0,
      streak: Number(value.streak) || 0,
      bestStreak: Number(value.bestStreak) || 0,
    };
  } catch {
    return emptyCareer;
  }
}

function playCue(enabled: boolean, win: boolean, victory = false) {
  if (!enabled) return;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(victory ? 523 : win ? 620 : 240, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(victory ? 1046 : win ? 920 : 160, context.currentTime + (victory ? 0.42 : 0.16));
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.23);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + (victory ? 0.52 : 0.24));
    oscillator.onended = () => void context.close();
  } catch {
    // Audio is optional; it must never block a game.
  }
}

function CardFace({ card, hidden = false, winner = false }: { card: Card | null; hidden?: boolean; winner?: boolean }) {
  if (hidden || !card) {
    return <div className="playing-card card-back" aria-label="Face-down card"><span>♠</span><i>SWIFT</i><b>♠</b></div>;
  }
  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  return (
    <div className={`playing-card ${red ? 'suit-red' : 'suit-black'} ${winner ? 'card-winner' : ''}`}>
      <img src={`/assets/card${card.rank}.png`} alt={rankName(card.rank)} draggable="false" />
      <span className="card-suit">{SUIT_SYMBOL[card.suit]}</span>
      <span className="card-rank">{rankName(card.rank)}</span>
    </div>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<Mode>('classic');
  const [warStyle, setWarStyle] = useState<WarStyle>('standard');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [tableTheme, setTableTheme] = useState<TableTheme>('emerald');
  const [avatar, setAvatar] = useState<Avatar>('♠');
  const [installAvailable, setInstallAvailable] = useState(false);
  const [playerDeck, setPlayerDeck] = useState<Card[]>([]);
  const [cpuDeck, setCpuDeck] = useState<Card[]>([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [cpuScore, setCpuScore] = useState(0);
  const [round, setRound] = useState(0);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [history, setHistory] = useState<Battle[]>([]);
  const [message, setMessage] = useState('Choose your game and enter the arena.');
  const [isDealing, setIsDealing] = useState(false);
  const [career, setCareer] = useState<Career>(loadCareer);
  useEffect(() => {
    const handlePrompt = () => setInstallAvailable(true);
    const handleUsed = () => setInstallAvailable(false);
    window.addEventListener('swiftcard-prompt-available', handlePrompt);
    window.addEventListener('swiftcard-prompt-used', handleUsed);
    return () => {
      window.removeEventListener('swiftcard-prompt-available', handlePrompt);
      window.removeEventListener('swiftcard-prompt-used', handleUsed);
    };
  }, []);

  const gameWinner: Outcome | null = screen !== 'finished'
    ? null
    : mode !== 'classic'
      ? playerScore === cpuScore ? 'tie' : playerScore > cpuScore ? 'player' : 'cpu'
      : playerDeck.length === 0 && cpuDeck.length === 0
        ? 'tie'
        : playerDeck.length > 0 ? 'player' : 'cpu';

  useEffect(() => {
    try { window.localStorage.setItem(CAREER_KEY, JSON.stringify(career)); } catch { /* storage is optional */ }
  }, [career]);

  const startGame = useCallback(() => {
    const deck = makeDeck();
    setPlayerDeck(deck.slice(0, 26));
    setCpuDeck(deck.slice(26));
    setPlayerScore(0);
    setCpuScore(0);
    setRound(0);
    setBattle(null);
    setHistory([]);
    setMessage(mode === 'classic' ? 'Classic War. Win every card you can.' : mode === 'local' ? `Local Duel. Player 1 vs Player 2 — first to ${TARGET_SCORE} points wins.` : `Quick match. First to ${TARGET_SCORE} points wins.`);
    setIsDealing(false);
    setScreen('playing');
  }, [mode]);

  const finishGame = useCallback((result: Outcome) => {
    setScreen('finished');
    setMessage(result === 'player' ? 'Victory is yours. The table belongs to you.' : result === 'cpu' ? 'The CPU takes the match. Run it back?' : 'An even match. Nobody takes the crown.');
    setCareer((current) => ({
      ...current,
      matches: current.matches + 1,
      wins: current.wins + (result === 'player' ? 1 : 0),
      losses: current.losses + (result === 'cpu' ? 1 : 0),
      streak: result === 'player' ? current.streak + 1 : result === 'cpu' ? 0 : current.streak,
      bestStreak: result === 'player' ? Math.max(current.bestStreak, current.streak + 1) : current.bestStreak,
    }));
    playCue(soundEnabled, result === 'player', result === 'player');
  }, [soundEnabled]);

  const deal = useCallback(() => {
    if (screen !== 'playing' || isDealing || playerDeck.length === 0 || cpuDeck.length === 0) return;

    const nextPlayerDeck = [...playerDeck];
    const nextCpuDeck = [...cpuDeck];
    const pile: Card[] = [];
    let playerFace = nextPlayerDeck.shift()!;
    let cpuFace = nextCpuDeck.shift()!;
    pile.push(playerFace, cpuFace);
    let wars = 0;
    let result: Outcome = 'tie';

    while (result === 'tie') {
      if (playerFace.rank > cpuFace.rank) result = 'player';
      else if (cpuFace.rank > playerFace.rank) result = 'cpu';
      else {
        wars += 1;
        let playerCanContinue = true;
        let cpuCanContinue = true;
        for (let i = 0; i < BURN_COUNT[warStyle]; i += 1) {
          const p = nextPlayerDeck.shift();
          const c = nextCpuDeck.shift();
          if (p) pile.push(p); else playerCanContinue = false;
          if (c) pile.push(c); else cpuCanContinue = false;
        }
        const pFace = nextPlayerDeck.shift();
        const cFace = nextCpuDeck.shift();
        if (pFace) pile.push(pFace);
        if (cFace) pile.push(cFace);
        if (!pFace || !cFace) {
          result = pFace ? 'player' : cFace ? 'cpu' : playerCanContinue && cpuCanContinue ? 'tie' : playerCanContinue ? 'player' : cpuCanContinue ? 'cpu' : 'tie';
          break;
        }
        playerFace = pFace;
        cpuFace = cFace;
      }
    }

    if (result === 'tie') {
      // Both sides ran out at the same time; the match is a draw.
      setPlayerDeck(nextPlayerDeck);
      setCpuDeck(nextCpuDeck);
      setBattle({ player: playerFace, cpu: cpuFace, outcome: result, wars, round: round + 1 });
      setRound((value) => value + 1);
      setHistory((items) => [{ player: playerFace, cpu: cpuFace, outcome: result, wars, round: round + 1 }, ...items].slice(0, 6));
      setIsDealing(true);
      window.setTimeout(() => { setIsDealing(false); finishGame('tie'); }, 360);
      return;
    }

    if (mode === 'classic') {
      if (result === 'player') nextPlayerDeck.push(...pile);
      else nextCpuDeck.push(...pile);
    } else if (result === 'player') {
      setPlayerScore((score) => score + 1);
    } else {
      setCpuScore((score) => score + 1);
    }

    const nextRound = round + 1;
    const record: Battle = { player: playerFace, cpu: cpuFace, outcome: result, wars, round: nextRound };
    setPlayerDeck(nextPlayerDeck);
    setCpuDeck(nextCpuDeck);
    setBattle(record);
    setRound(nextRound);
    setHistory((items) => [record, ...items].slice(0, 6));
    setCareer((current) => ({ ...current, wars: current.wars + wars }));

    const roundText = wars > 0 ? `War ×${wars}: ` : '';
    setMessage(result === 'player'
      ? `${roundText}${rankName(playerFace.rank)} ${SUIT_SYMBOL[playerFace.suit]} beats ${rankName(cpuFace.rank)} ${SUIT_SYMBOL[cpuFace.suit]} — your pile!`
      : `${roundText}${rankName(cpuFace.rank)} ${SUIT_SYMBOL[cpuFace.suit]} beats ${rankName(playerFace.rank)} ${SUIT_SYMBOL[playerFace.suit]} — CPU takes it.`);
    setIsDealing(true);

    const quickWinner = mode !== 'classic'
      ? (playerScore + (result === 'player' ? 1 : 0) >= TARGET_SCORE ? 'player'
        : cpuScore + (result === 'cpu' ? 1 : 0) >= TARGET_SCORE ? 'cpu'
          : nextPlayerDeck.length === 0 || nextCpuDeck.length === 0
            ? playerScore + (result === 'player' ? 1 : 0) === cpuScore + (result === 'cpu' ? 1 : 0) ? 'tie'
              : playerScore + (result === 'player' ? 1 : 0) > cpuScore + (result === 'cpu' ? 1 : 0) ? 'player' : 'cpu'
            : null)
      : nextPlayerDeck.length === 0 || nextCpuDeck.length === 0
        ? nextPlayerDeck.length === 0 && nextCpuDeck.length === 0 ? 'tie' : nextPlayerDeck.length > 0 ? 'player' : 'cpu'
        : null;

    window.setTimeout(() => {
      setIsDealing(false);
      if (quickWinner) finishGame(quickWinner);
      else playCue(soundEnabled, result === 'player');
    }, 360);
  }, [screen, isDealing, playerDeck, cpuDeck, warStyle, mode, round, playerScore, cpuScore, finishGame, soundEnabled]);

  const backToMenu = useCallback(() => {
    setScreen('menu');
    setIsDealing(false);
    setMessage('Choose your game and enter the arena.');
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || event.target instanceof HTMLButtonElement || event.target instanceof HTMLSelectElement) return;
      event.preventDefault();
      if (screen === 'playing') deal();
      else if (screen === 'finished') startGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, deal, startGame]);

  return (
    <main className={`game-shell theme-${tableTheme}`}>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="/" onClick={(event) => { event.preventDefault(); backToMenu(); }} aria-label="Swift Card Game home">
          <span className="brand-mark">♠</span><span>SWIFT<span className="brand-light">CARD</span></span>
        </a>
        <div className="topbar-actions">
          {installAvailable && <button className="sound-toggle" onClick={() => window.dispatchEvent(new Event('swiftcard-install'))}>⇩ INSTALL</button>}
          <button className="sound-toggle" onClick={() => setSoundEnabled((value) => !value)} aria-pressed={soundEnabled}>
            <span>{soundEnabled ? '♫' : '♪'}</span> SOUND {soundEnabled ? 'ON' : 'OFF'}
          </button>
          <div className="topbar-meta"><span className="live-dot" /><span>52-CARD DECK</span></div>
        </div>
      </header>

      {screen === 'menu' && (
        <section className="menu-screen">
          <div className="intro menu-intro">
            <p className="eyebrow">SHUFFLE UP. SHOW DOWN.</p>
            <h1>Every card has <span>a story.</span></h1>
            <p className="intro-copy">A classic battle of luck, nerve, and one very unpredictable deck.</p>
          </div>
          <div className="menu-cards" aria-hidden="true">
            <div className="menu-card menu-card-one">A<span>♠</span></div>
            <div className="menu-card menu-card-two">K<span>♥</span></div>
            <div className="menu-card menu-card-three">Q<span>♦</span></div>
          </div>
          <div className="setup-panel">
            <div className="setup-heading"><span>01</span><div><strong>CHOOSE YOUR GAME</strong><small>Two ways to rule the table</small></div></div>
            <div className="mode-options">
              <button className={`mode-option ${mode === 'classic' ? 'selected' : ''}`} onClick={() => setMode('classic')} aria-pressed={mode === 'classic'}>
                <span className="mode-icon">♛</span><strong>CLASSIC WAR</strong><small>Play the full 52-card deck. Collect every card to win.</small><i>{mode === 'classic' ? 'SELECTED' : 'SELECT'}</i>
              </button>
              <button className={`mode-option ${mode === 'quick' ? 'selected' : ''}`} onClick={() => setMode('quick')} aria-pressed={mode === 'quick'}>
                <span className="mode-icon">⚡</span><strong>QUICK MATCH</strong><small>Fast rounds. First to {TARGET_SCORE} points wins.</small><i>{mode === 'quick' ? 'SELECTED' : 'SELECT'}</i>
              </button>
              <button className={`mode-option ${mode === 'local' ? 'selected' : ''}`} onClick={() => setMode('local')} aria-pressed={mode === 'local'}>
                <span className="mode-icon">♟</span><strong>LOCAL DUEL</strong><small>Two human players on one device. First to {TARGET_SCORE} points wins.</small><i>{mode === 'local' ? 'SELECTED' : 'SELECT'}</i>
              </button>
            </div>
            <div className="setup-heading setup-heading-second"><span>02</span><div><strong>WAR INTENSITY</strong><small>How many cards are burned before a showdown?</small></div></div>
            <div className="war-options">
              {(['casual', 'standard', 'brutal'] as WarStyle[]).map((style) => (
                <button key={style} className={`war-option ${warStyle === style ? 'selected' : ''}`} onClick={() => setWarStyle(style)} aria-pressed={warStyle === style}>
                  <strong>{style.toUpperCase()}</strong><small>{BURN_COUNT[style]} down</small>
                </button>
              ))}
            </div>
            <div className="setup-heading setup-heading-second"><span>03</span><div><strong>YOUR PLAYER</strong><small>Choose your table identity</small></div></div>
            <div className="avatar-options" aria-label="Choose player avatar">{AVATARS.map((item) => <button key={item} className={`avatar-option ${avatar === item ? 'selected' : ''}`} onClick={() => setAvatar(item)} aria-label={`Choose avatar ${item}`} aria-pressed={avatar === item}>{item}</button>)}</div>
            <div className="setup-heading setup-heading-second"><span>04</span><div><strong>TABLE THEME</strong><small>Set the mood for your match</small></div></div>
            <div className="theme-options">{THEMES.map((item) => <button key={item.id} className={`theme-option theme-swatch-${item.id} ${tableTheme === item.id ? 'selected' : ''}`} onClick={() => setTableTheme(item.id)} aria-pressed={tableTheme === item.id}>{item.name}</button>)}</div>
            <button className="deal-button start-button" onClick={startGame}><span>ENTER THE ARENA</span><span className="button-arrow">↗</span></button>
            <p className="menu-footnote">A fair shuffle. No pay-to-win. Just you and the cards.</p>
          </div>
          <CareerPanel career={career} />
        </section>
      )}

      {screen !== 'menu' && (
        <section className="game-content" aria-label="Card game">
          <div className="intro">
            <p className="eyebrow">{mode === 'classic' ? 'CLASSIC WAR · FULL DECK' : mode === 'local' ? `LOCAL DUEL · FIRST TO ${TARGET_SCORE}` : `QUICK MATCH · FIRST TO ${TARGET_SCORE}`}</p>
            <h1>{screen === 'finished' ? <>{gameWinner === 'player' ? 'You own' : gameWinner === 'cpu' ? 'The CPU owns' : 'A perfect'} <span>the table.</span></> : <>Ready to go <span>to war?</span></>}</h1>
            <p className="intro-copy">{mode === 'classic' ? 'Win the pile and grow your deck. Empty your opponent’s deck to win.' : mode === 'local' ? 'Two players. One device. Take turns around the table and settle the score.' : `Win rounds and reach ${TARGET_SCORE} points before the CPU.`}</p>
          </div>
          {screen === 'finished' && <div className={`victory-overlay ${gameWinner === 'player' ? 'victory-win' : gameWinner === 'cpu' ? 'victory-loss' : 'victory-draw'}`} role="status" aria-live="polite"><div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--i': index } as CSSProperties} />)}</div><div className="victory-card"><span className="victory-icon">{gameWinner === 'player' ? '♛' : gameWinner === 'cpu' ? '⚔' : '✦'}</span><p className="eyebrow">{gameWinner === 'player' ? 'CHAMPION' : gameWinner === 'cpu' ? 'MATCH OVER' : 'DEAD EVEN'}</p><h2>{gameWinner === 'player' ? 'Victory is yours.' : gameWinner === 'cpu' ? 'The CPU wins.' : 'A draw.'}</h2><p>{gameWinner === 'player' ? 'A masterful run. The crown is yours.' : gameWinner === 'cpu' ? 'The cards had other plans. Ready for a rematch?' : 'Neither side could claim the table.'}</p><button className="deal-button" onClick={startGame}><span>PLAY AGAIN</span><span className="button-arrow">↗</span></button><button className="victory-menu" onClick={backToMenu}>BACK TO LOBBY</button></div></div>}
          <section className="scoreboard" aria-label="Scoreboard">
            <div className={`score-side ${(mode === 'classic' ? playerDeck.length : playerScore) > (mode === 'classic' ? cpuDeck.length : cpuScore) ? 'is-ahead' : ''}`}>
              <span className="score-label">{mode === 'local' ? 'PLAYER 1' : 'YOU'}</span>
              <strong>{mode === 'classic' ? playerDeck.length : playerScore}</strong>
              <span className="score-caption">{mode === 'classic' ? 'YOUR DECK' : 'POINTS'}</span>
            </div>
            <div className="score-center"><span className="round-label">ROUND</span><strong>{String(round).padStart(2, '0')}</strong><span className="round-divider"><i /></span><span className="target-label">{mode === 'classic' ? '52 CARDS' : `FIRST TO ${TARGET_SCORE}`}</span></div>
            <div className={`score-side score-side-right ${(mode === 'classic' ? cpuDeck.length : cpuScore) > (mode === 'classic' ? playerDeck.length : playerScore) ? 'is-ahead' : ''}`}>
              <span className="score-label">{mode === 'local' ? 'PLAYER 2' : 'OPPONENT'}</span><strong>{mode === 'classic' ? cpuDeck.length : cpuScore}</strong><span className="score-caption">{mode === 'classic' ? 'CPU DECK' : mode === 'local' ? 'POINTS' : 'CPU POINTS'}</span>
            </div>
          </section>
          <div className="deck-counts"><span>♠ {mode === 'local' ? 'PLAYER 1' : 'YOUR'} DECK <b>{playerDeck.length} CARDS</b></span><span>{mode === 'local' ? 'PLAYER 2' : 'CPU'} DECK <b>{cpuDeck.length} CARDS ♣</b></span></div>
          <section className="battlefield" aria-label="Current cards">
            <div className="player-zone"><div className="zone-heading"><span className="zone-indicator" /> {avatar} {mode === 'local' ? 'PLAYER 1' : 'YOUR'} HAND</div><div className={isDealing ? 'card-stage card-stage-dealing' : 'card-stage'}><CardFace card={battle?.player ?? null} winner={battle?.outcome === 'player'} /></div><span className="card-owner">PLAYER</span></div>
            <div className="versus"><span>VS</span><i /></div>
            <div className="player-zone"><div className="zone-heading zone-heading-right">{mode === 'local' ? 'PLAYER 2' : 'CPU'} HAND <span className="zone-indicator" /></div><div className={isDealing ? 'card-stage card-stage-dealing' : 'card-stage'}><CardFace card={battle?.cpu ?? null} winner={battle?.outcome === 'cpu'} /></div><span className="card-owner">{mode === 'local' ? 'PLAYER 2' : 'COMPUTER'}</span></div>
          </section>
          <div className={`game-message ${screen === 'finished' ? 'message-final' : ''}`} role="status" aria-live="polite"><span className="message-spark">✦</span>{message}<span className="message-spark">✦</span></div>
          {battle?.wars ? <p className="war-announcement">⚔ {battle.wars} WAR SHOWDOWN{battle.wars > 1 ? 'S' : ''} · {BURN_COUNT[warStyle]} CARDS DOWN EACH</p> : null}
          <div className="action-row">
            {screen === 'playing' ? <button className="deal-button" onClick={deal} disabled={isDealing || playerDeck.length === 0 || cpuDeck.length === 0}><span>{isDealing ? 'COLLECTING...' : 'DEAL NEXT ROUND'}</span><span className="button-arrow">↗</span></button> : <button className="deal-button" onClick={startGame}><span>PLAY AGAIN</span><span className="button-arrow">↗</span></button>}
            <button className="reset-button" onClick={backToMenu} aria-label="Back to game setup" title="Game setup">⌂</button>
          </div>
          <p className="keyboard-hint">PRESS <kbd>SPACE</kbd> TO {screen === 'finished' ? 'PLAY AGAIN' : 'DEAL'}</p>
          <section className="history-panel" aria-label="Recent rounds">
            <div className="history-heading"><span>RECENT ROUNDS</span><span>{history.length ? 'LAST 6' : 'NO ROUNDS YET'}</span></div>
            {history.length ? <div className="history-list">{history.map((item) => <div className="history-item" key={item.round}><span className="history-round">#{String(item.round).padStart(2, '0')}</span><span className="history-cards">{rankName(item.player.rank)} {SUIT_SYMBOL[item.player.suit]} <i>—</i> {rankName(item.cpu.rank)} {SUIT_SYMBOL[item.cpu.suit]}</span><span className={`history-result result-${item.outcome}`}>{item.outcome === 'player' ? 'YOU WIN' : item.outcome === 'cpu' ? 'CPU WINS' : 'DRAW'}{item.wars > 0 ? ` · WAR ×${item.wars}` : ''}</span></div>)}</div> : <p className="empty-history">Your battles will appear here.</p>}
          </section>
        </section>
      )}

      <footer className="footer"><span>SWIFTCARDGAME <i>·</i> BUILT FOR THE LOVE OF THE GAME</span><span>♠ &nbsp; ♥ &nbsp; ♦ &nbsp; ♣</span></footer>
    </main>
  );
}

function CareerPanel({ career }: { career: Career }) {
  return (
    <section className="stats-panel career-panel" aria-label="Career statistics">
      <div className="stats-heading"><span>YOUR CAREER</span><span className="career-win-rate">{career.matches ? Math.round((career.wins / career.matches) * 100) : 0}% WIN RATE</span></div>
      <div className="stats-grid">
        <div className="stat-cell"><strong>{career.matches}</strong><span>MATCHES</span></div>
        <div className="stat-cell"><strong>{career.wins}</strong><span>WINS</span></div>
        <div className="stat-cell"><strong>{career.wars}</strong><span>WARS</span></div>
        <div className="stat-cell"><strong>{career.bestStreak}</strong><span>BEST STREAK</span></div>
      </div>
      <p className="stats-note">Career record is saved on this device.</p>
    </section>
  );
}

export default App;
