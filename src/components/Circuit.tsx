import { useEffect, useRef, useState } from "react";
import "./circuit.css";

const cycleSeconds = 2.8;

// Each segment starts when the leading edge reaches its junction.
const tracks: [string, number, number][] = [
  ["M-4 400H142", 0, 0.2],
  ["M142 400H350", 0.2, 0.26],
  ["M350 400H604", 0.46, 0.34],
  ["M142 400L231 311Q238 304 250 304H326", 0.2, 0.3],
  ["M326 304H460Q471 304 479 312L567 400", 0.5, 0.26],
  ["M326 304L410 220V142L469 83H552", 0.5, 0.46],
  ["M350 400L414 336H467L531 400", 0.46, 0.25],
  ["M-4 343H117L204 256Q212 248 224 248H302L363 187V41", 0, 0.76],
  ["M-4 321H105L201 225H274", 0, 0.42],
  ["M-4 190H110L174 126H256L304 78V-4", 0, 0.64],
  ["M110 190L171 251", 0.15, 0.12],
  ["M-4 104H74L145 33H204", 0, 0.32],
  ["M231 311V343L207 367H99", 0.36, 0.24],
  ["M410 220H501L557 276", 0.66, 0.22],
  ["M-4 378H61", 0, 0.09],
];
const pads = [
  [142, 400],
  [350, 400],
  [326, 304],
  [552, 83],
  [363, 41],
  [274, 225],
  [110, 190],
  [204, 33],
  [99, 367],
  [410, 220],
  [557, 276],
  [61, 378],
];
const logoTracks: [string, number, number][] = [
  ["M0 125H55L91 89H129L215 20", 0.8, 0.29],
  ["M55 125L94 164H124L103 234", 0.87, 0.24],
  ["M215 20L93 140H147L103 234", 1.09, 0.25],
  ["M103 234L222 107L206 158H290L330 125", 1.34, 0.26],
  ["M215 20L176 103H288L330 125", 1.09, 0.51],
];

function Trace({
  segment: [d, start, duration],
  reverse = false,
}: {
  segment: [string, number, number];
  reverse?: boolean;
}) {
  const delay = reverse ? 2.4 - start - duration : start;
  return (
    <g>
      <path d={d} />
      {[0.45, 0.14].map((length, i) => (
        <path
          key={length}
          d={d}
          pathLength="1"
          className={i ? "arc-core" : "arc-tail"}
          strokeDasharray={length + " 3"}
          strokeDashoffset={length}
        >
          <animate
            attributeName="stroke-dashoffset"
            dur={cycleSeconds + "s"}
            repeatCount="indefinite"
            begin={delay + "s"}
            values={reverse ? `-1;${length};${length}` : `${length};-1;-1`}
            keyTimes={`0;${(duration * (1 + length)) / cycleSeconds};1`}
          />
        </path>
      ))}
    </g>
  );
}

function Wing({ right = false }: { right?: boolean }) {
  return (
    <svg
      className={right ? "wire right" : "wire"}
      viewBox="0 0 600 800"
      preserveAspectRatio="none"
    >
      {[false, true].map((bottom) => (
        <g
          key={String(bottom)}
          transform={bottom ? "translate(0 800) scale(1 -1)" : undefined}
        >
          {tracks.map((segment, i) =>
            bottom && i < 3 ? null : (
              <Trace key={i} segment={segment} reverse={right} />
            ),
          )}
          {pads.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill="#100e09" />
          ))}
          {[142, 350].map((x, i) => (
            <path
              key={x}
              className="spark"
              d={`M${x} 400l-11 -18m11 18l6 -24m-6 24l18 -9`}
              style={{
                animationDelay:
                  (right ? 2.4 - [0.2, 0.46][i] : [0.2, 0.46][i]) + "s",
              }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function Circuit({
  done,
  onReveal,
}: {
  done: boolean;
  onReveal: () => void;
}) {
  const chip = useRef<SVGSVGElement>(null);
  const [cycled, setCycled] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const svg = chip.current;
    if (!svg) return;
    let timer: number;
    const checkCycle = () => {
      const remaining = cycleSeconds - svg.getCurrentTime();
      if (remaining <= 0) setCycled(true);
      else timer = window.setTimeout(checkCycle, remaining * 1000);
    };
    checkCycle();
    return () => window.clearTimeout(timer);
  }, []);
  if (hidden) return null;
  return (
    <div
      aria-hidden="true"
      className={"circuit" + (done && cycled ? " charged" : "")}
      onAnimationStart={(e) => {
        if (e.target === e.currentTarget) onReveal();
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setHidden(true);
      }}
    >
      <Wing />
      <svg ref={chip} className="chip" viewBox="0 0 330 250">
        <defs>
          <mask id="chip-logo">
            <image href="/logo.png" width="330" height="250" />
          </mask>
          <filter id="chip-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <g className="chip-light">
          <g filter="url(#chip-glow)">
            <rect
              width="330"
              height="250"
              mask="url(#chip-logo)"
              fill="#ffad00"
            />
          </g>
          <rect
            mask="url(#chip-logo)"
            width="330"
            height="250"
            fill="#ffcc08"
          />
        </g>
        <g mask="url(#chip-logo)" className="chip-flash">
          <rect width="330" height="250" fill="#fffbd6" />
        </g>
        {logoTracks.map((segment, i) => (
          <Trace key={i} segment={segment} />
        ))}
      </svg>
      <Wing right />
    </div>
  );
}
