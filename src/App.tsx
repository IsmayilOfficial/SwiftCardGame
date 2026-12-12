import { useState } from 'react';

const MIN_CARD = 2;
const MAX_CARD = 14;

function drawRandomCard(): number {
  return Math.floor(Math.random() * (MAX_CARD - MIN_CARD + 1)) + MIN_CARD;
}

export function App() {
  const [randNum1, setRandNum1] = useState<number>(2);
  const [randNum2, setRandNum2] = useState<number>(2);
  const [score1, setScore1] = useState<number>(0);
  const [score2, setScore2] = useState<number>(0);

  const handleDeal = () => {
    const nextCard1 = drawRandomCard();
    const nextCard2 = drawRandomCard();

    setRandNum1(nextCard1);
    setRandNum2(nextCard2);

    if (nextCard1 > nextCard2) {
      setScore1((prev) => prev + 1);
    } else if (nextCard2 > nextCard1) {
      setScore2((prev) => prev + 1);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden select-none">
      <img
        src="/assets/Background.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
      />

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-[414px] flex-col items-center">
        <div className="flex-1" />

        <img
          src="/assets/logo.png"
          alt="War"
          width={122}
          height={67}
          className="h-[67px] w-[122px] object-contain"
          draggable={false}
        />

        <div className="flex-1" />

        <div className="flex items-center justify-center gap-2">
          <img
            src={`/assets/card${randNum1}.png`}
            alt={`Player card ${randNum1}`}
            width={120}
            height={170}
            className="h-[170px] w-[120px] object-contain"
            draggable={false}
          />
          <img
            src={`/assets/card${randNum2}.png`}
            alt={`CPU card ${randNum2}`}
            width={120}
            height={170}
            className="h-[170px] w-[120px] object-contain"
            draggable={false}
          />
        </div>

        <div className="flex-1" />

        <button
          type="button"
          onClick={handleDeal}
          aria-label="Deal"
          className="cursor-pointer border-0 bg-transparent p-0 transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <img
            src="/assets/dealbutton.png"
            alt="Deal"
            width={82}
            height={31}
            className="h-[31px] w-[82px] object-contain"
            draggable={false}
          />
        </button>

        <div className="flex-1" />

        <div className="flex w-full items-center justify-between text-white">
          <div className="flex flex-col items-center pl-5">
            <span className="mb-5 text-[17px] font-bold leading-none">
              Player
            </span>
            <span className="text-[17px] leading-none">{score1}</span>
          </div>

          <div className="flex flex-col items-center pr-5">
            <span className="mb-5 text-[17px] font-bold leading-none">
              CPU
            </span>
            <span className="text-[17px] leading-none">{score2}</span>
          </div>
        </div>

        <div className="flex-1" />
      </main>
    </div>
  );
}

export default App;
