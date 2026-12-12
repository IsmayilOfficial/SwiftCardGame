import { useCallback, useEffect, useState } from 'react';

type Side = 'player' | 'cpu' | 'tie';
type Round = { player: number; cpu: number; winner: Side; number: number; wars: number };
type Stats = { roundsWon: number; roundsLost: number; warsWon: number; ties: number };

const TARGET_SCORE = 10;
const MIN_CARD = 2;
const MAX_CARD = 14;
const MAX_WARS_PER_ROUND = 8;
const STATS_KEY = 'swiftcardgame-stats-v2';

const emptyStats: Stats = { roundsWon: 0, roundsLost: 0, warsWon: 0, ties: 0 };

function drawRandomCard(): number {
  return Math.floor(Math.random() * (MAX_CARD - MIN_CARD + 1)) + MIN_CARD;
}

function cardName(value: number): string {
  if (value === 11) return 'Jack';
  if (value === 12) return 'Queen';
  if (value === 13) return 'King';
  if (value === 14) return 'Ace';
  return String(value);
}

function playCue(enabled: boolean, won: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(won ? 660 : 260, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(won ? 880 : 180, context.currentTime + 0.13);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.2);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.21);
    oscillator.onended = () => void context.close();
  } catch {
    // Audio is an optional enhancement; gameplay remains available if it is blocked.
  }
}

function loadStats(): Stats {
  if (typeof window === 'undefined') return emptyStats;
  try {
    const saved = window.localStorage.getItem(STATS_KEY);
    if (!saved) return emptyStats;
    const parsed = JSON.parse(saved) as Partial<Stats>;
    return {
      roundsWon: Number(parsed.roundsWon) || 0,
      roundsLost: Number(parsed.roundsLost) || 0,
      warsWon: Number(parsed.warsWon) || 0,
      ties: Number(parsed.ties) || 0,
    };
  } catch {
    return emptyStats;
  }
}

function App() {
  const [playerCard, setPlayerCard] = useState(2);
  const [cpuCard, setCpuCard] = useState(2);
  const [playerScore, setPlayerScore] = useState(0);
  const [cpuScore, setCpuScore] = useState(0);
  const [round, setRound] = useState(0);
  const [history, setHistory] = useState<Round[]>([]);
  const [message, setMessage] = useState('Ready when you are');
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isDealing, setIsDealing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [stats, setStats] = useState<Stats>(loadStats);

  const gameOver = playerScore >= TARGET_SCORE || cpuScore >= TARGET_SCORE;
  const winner = playerScore >= TARGET_SCORE ? 'You win the match!' : 'CPU wins the match';

  useEffect(() => {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // Private browsing or storage restrictions should not interrupt a match.
    }
  }, [stats]);

  const deal = useCallback(() => {
    if (gameOver || isDealing) return;

    let nextPlayer = drawRandomCard();
    let nextCpu = drawRandomCard();
    let warCount = 0;

    // A tied battle escalates: three hidden draws, then a face-up showdown.
    while (nextPlayer === nextCpu && warCount < MAX_WARS_PER_ROUND) {
      warCount += 1;
      for (let card = 0; card < 3; card += 1) {
        drawRandomCard();
        drawRandomCard();
      }
      nextPlayer = drawRandomCard();
      nextCpu = drawRandomCard();
    }

    const nextRound = round + 1;
    const result: Side =
      nextPlayer > nextCpu ? 'player' : nextCpu > nextPlayer ? 'cpu' : 'tie';

    setIsDealing(true);
    setHasPlayed(true);
    setPlayerCard(nextPlayer);
    setCpuCard(nextCpu);
    setRound(nextRound);
    setHistory((current) => [
      { player: nextPlayer, cpu: nextCpu, winner: result, number: nextRound, wars: warCount },
      ...current,
    ].slice(0, 5));

    if (result === 'player') {
      setPlayerScore((score) => score + 1);
      setStats((current) => ({
        ...current,
        roundsWon: current.roundsWon + 1,
        warsWon: current.warsWon + (warCount > 0 ? 1 : 0),
      }));
      setMessage(warCount
        ? `You won the war after ${warCount} showdown${warCount === 1 ? '' : 's'} — point to you!`
        : `${cardName(nextPlayer)} beats ${cardName(nextCpu)} — point to you!`);
      playCue(soundEnabled, true);
    } else if (result === 'cpu') {
      setCpuScore((score) => score + 1);
      setStats((current) => ({ ...current, roundsLost: current.roundsLost + 1 }));
      setMessage(warCount
        ? `CPU survived ${warCount} war showdown${warCount === 1 ? '' : 's'} and takes the point.`
        : `${cardName(nextCpu)} beats ${cardName(nextPlayer)} — CPU takes it.`);
      playCue(soundEnabled, false);
    } else {
      setStats((current) => ({ ...current, ties: current.ties + 1 }));
      setMessage('An unbelievable stalemate. No points this round.');
      playCue(soundEnabled, false);
    }

    window.setTimeout(() => setIsDealing(false), 420);
  }, [gameOver, isDealing, round, soundEnabled]);

  const reset = useCallback(() => {
    setPlayerCard(2);
    setCpuCard(2);
    setPlayerScore(0);
    setCpuScore(0);
    setRound(0);
    setHistory([]);
    setMessage('New match. Make your move!');
    setHasPlayed(false);
    setIsDealing(false);
  }, []);

  const resetStats = useCallback(() => {
    setStats(emptyStats);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (gameOver) reset();
        else deal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deal, gameOver, reset]);

  return (
    <main className="game-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="topbar">
        <a className="brand" href="/" aria-label="Swift Card Game home">
          <span className="brand-mark">♠</span>
          <span>SWIFT<span className="brand-light">CARD</span></span>
        </a>
        <div className="topbar-actions">
          <button className="sound-toggle" onClick={() => setSoundEnabled((enabled) => !enabled)} aria-pressed={soundEnabled}>
            <span>{soundEnabled ? '♫' : '♪'}</span> SOUND {soundEnabled ? 'ON' : 'OFF'}
          </button>
          <div className="topbar-meta">
            <span className="live-dot" />
            <span>LOCAL MATCH</span>
          </div>
        </div>
      </header>

      <section className="game-content" aria-label="Card game">
        <div className="intro">
          <p className="eyebrow">THE CLASSIC CARD BATTLE</p>
          <h1>Ready to go <span>to war?</span></h1>
          <p className="intro-copy">Higher card wins. Ties trigger a War showdown. First to {TARGET_SCORE} points takes the crown.</p>
        </div>

        <section className="scoreboard" aria-label="Scoreboard">
          <div className={`score-side ${playerScore > cpuScore ? 'is-ahead' : ''}`}>
            <span className="score-label">YOU</span>
            <strong>{playerScore.toString().padStart(2, '0')}</strong>
            <span className="score-caption">PLAYER</span>
          </div>
          <div className="score-center">
            <span className="round-label">ROUND</span>
            <strong>{String(round).padStart(2, '0')}</strong>
            <span className="round-divider"><i /></span>
            <span className="target-label">FIRST TO {TARGET_SCORE}</span>
          </div>
          <div className={`score-side score-side-right ${cpuScore > playerScore ? 'is-ahead' : ''}`}>
            <span className="score-label">OPPONENT</span>
            <strong>{cpuScore.toString().padStart(2, '0')}</strong>
            <span className="score-caption">CPU</span>
          </div>
        </section>

        <section className="battlefield" aria-label="Current cards">
          <div className="player-zone">
            <div className="zone-heading"><span className="zone-indicator" /> YOUR HAND</div>
            <div className={`playing-card ${hasPlayed && playerCard > cpuCard ? 'card-winner' : ''} ${isDealing ? 'card-deal' : ''}`}>
              <img src={`/assets/card${playerCard}.png`} alt={hasPlayed ? cardName(playerCard) : 'Your starting card'} draggable="false" />
              {hasPlayed && <span className="card-value">{cardName(playerCard)}</span>}
            </div>
            <span className="card-owner">PLAYER</span>
          </div>

          <div className="versus"><span>VS</span><i /></div>

          <div className="player-zone">
            <div className="zone-heading zone-heading-right">CPU HAND <span className="zone-indicator" /></div>
            <div className={`playing-card ${hasPlayed && cpuCard > playerCard ? 'card-winner' : ''} ${isDealing ? 'card-deal' : ''}`}>
              <img src={`/assets/card${cpuCard}.png`} alt={hasPlayed ? cardName(cpuCard) : 'CPU starting card'} draggable="false" />
              {hasPlayed && <span className="card-value">{cardName(cpuCard)}</span>}
            </div>
            <span className="card-owner">COMPUTER</span>
          </div>
        </section>

        <div className={`game-message ${gameOver ? 'message-final' : ''}`} role="status" aria-live="polite">
          <span className="message-spark">✦</span>
          {gameOver ? winner : message}
          <span className="message-spark">✦</span>
        </div>

        <div className="action-row">
          <button className="deal-button" onClick={gameOver ? reset : deal} disabled={isDealing}>
            <span>{gameOver ? 'PLAY AGAIN' : hasPlayed ? 'DEAL NEXT ROUND' : 'DEAL CARDS'}</span>
            <span className="button-arrow">↗</span>
          </button>
          <button className="reset-button" onClick={reset} aria-label="Reset match" title="Reset match">↻</button>
        </div>
        <p className="keyboard-hint">PRESS <kbd>SPACE</kbd> TO {gameOver ? 'PLAY AGAIN' : 'DEAL'}</p>

        <section className="history-panel" aria-label="Recent rounds">
          <div className="history-heading">
            <span>RECENT ROUNDS</span>
            <span>{history.length ? 'LAST 5' : 'NO ROUNDS YET'}</span>
          </div>
          {history.length ? (
            <div className="history-list">
              {history.map((item) => (
                <div className="history-item" key={item.number}>
                  <span className="history-round">#{String(item.number).padStart(2, '0')}</span>
                  <span className="history-cards">{cardName(item.player)} <i>—</i> {cardName(item.cpu)}</span>
                  <span className={`history-result result-${item.winner}`}>
                    {item.winner === 'player' ? 'YOU +1' : item.winner === 'cpu' ? 'CPU +1' : 'TIE'}
                    {item.wars > 0 && <small className="war-count"> · WAR ×{item.wars}</small>}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-history">Your battles will show up here. Deal your first cards.</p>
          )}
        </section>

        <section className="stats-panel" aria-label="Career statistics">
          <div className="stats-heading">
            <span>YOUR RECORD</span>
            <button onClick={resetStats} className="stats-reset">RESET STATS</button>
          </div>
          <div className="stats-grid">
            <div className="stat-cell"><strong>{stats.roundsWon}</strong><span>ROUNDS WON</span></div>
            <div className="stat-cell"><strong>{stats.roundsLost}</strong><span>ROUNDS LOST</span></div>
            <div className="stat-cell"><strong>{stats.warsWon}</strong><span>WARS WON</span></div>
            <div className="stat-cell"><strong>{stats.ties}</strong><span>STALEMATES</span></div>
          </div>
          <p className="stats-note">Stats are saved on this device.</p>
        </section>
      </section>

      <footer className="footer">
        <span>SWIFTCARDGAME <i>·</i> BUILT FOR THE LOVE OF THE GAME</span>
        <span>♠ &nbsp; ♥ &nbsp; ♦ &nbsp; ♣</span>
      </footer>
    </main>
  );
}

export default App;
