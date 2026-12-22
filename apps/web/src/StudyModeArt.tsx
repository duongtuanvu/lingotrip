import type { studyLanguages } from "./study-entry.ts";
type Item = (typeof studyLanguages)[number];
export function StudyModeArt({ world, item }: { world: boolean; item: Item }) {
  return world ? (
    <figure className="art artworld" aria-hidden="true">
      <div className="mapdots"></div>
      <svg className="globeobj" viewBox="0 0 350 310">
        <defs>
          <clipPath id="circleGlobe">
            <circle cx="175" cy="160" r="116" />
          </clipPath>
          <radialGradient id="sea" cx=".28" cy=".22" r=".9">
            <stop stopColor="#ebf5d8" />
            <stop offset=".58" stopColor="#a8d3bc" />
            <stop offset="1" stopColor="#5e9c8c" />
          </radialGradient>
        </defs>
        <circle cx="175" cy="160" r="117" fill="#568b7b" />
        <g clipPath="url(#circleGlobe)">
          <circle cx="175" cy="160" r="116" fill="url(#sea)" />
          <g fill="#719d72" stroke="#669569" strokeWidth="1.2">
            <path d="m60 106 31-22 27 5 7 9 17-9 9 4-3 10-13 4-3 11-14 8-6 20-8 2-11-10-19 6-13-11zM101 151l12 1 9 12 17 4 13 9-3 12-11 6-2 9-11 7-4 13-7 2-2-24-6-6 1-13-10-15zM146 64l13-5 12 4-7 10-13 7-9-3zM171 104l13-8 11 3 8-6 11-15 17 4 5-7 26 11 20 13 9 11-7 8-11-5-13 2-6 8-13-3-7 7-9 2-3 14-11-8-3-11-14-6-8-6-8 6-9-2zM186 125l14 3 9 9 13 2-1 13-9 10-4 14-8 9-5-7-1-17-12-7-4-15zM222 176l8-7 12 3 8-4 7 7 9 6-8 8-13-2-11 4-10-4z" />
          </g>
          <g fill="none" stroke="#f3f8e3" strokeWidth="1" opacity=".68">
            <ellipse
              cx="175"
              cy="160"
              rx="72"
              ry="116"
              transform="rotate(-18 175 160)"
            />
            <ellipse
              cx="175"
              cy="160"
              rx="28"
              ry="116"
              transform="rotate(-18 175 160)"
            />
            <path d="M52 110q122 40 221-59M53 151q111 50 236-40M64 193q116 45 239-39M91 228q104 35 197-27" />
          </g>
        </g>
        <ellipse
          cx="167"
          cy="163"
          rx="155"
          ry="66"
          transform="rotate(-26 167 163)"
          fill="none"
          stroke="#478775"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <circle
          cx="286"
          cy="88"
          r="5"
          fill="#e3a653"
          stroke="#fff6d5"
          strokeWidth="2"
        />
      </svg>
      <img className="globetrotter" src="/art/chibi/female-front.webp" alt="" />
      <div className="hi">{item.greeting}</div>
    </figure>
  ) : (
    <figure className="art artwords" aria-hidden="true">
      <div className="desk"></div>
      <div className="cardback"></div>
      <div className="underpaper"></div>
      <div className="minicard">
        <span className="mctop">{item.symbol}</span>
        <strong className="sample">{item.word}</strong>
        <span className="micromark"></span>
        <span className="samplepron">{item.reading}</span>
      </div>
      <svg className="apple" viewBox="0 0 108 110">
        <defs>
          <linearGradient id="fruitShade" x1="0" y1="0" x2=".9" y2=".9">
            <stop stopColor="#ff9b71" />
            <stop offset=".31" stopColor="#ef6955" />
            <stop offset="1" stopColor="#b74343" />
          </linearGradient>
        </defs>
        <path
          d="M53 37C42 26 20 28 11 43 0 61 15 93 29 101c8 5 15-2 23-1 9 1 14 7 24 1 16-10 36-43 24-60-12-16-31-15-47-4z"
          fill="url(#fruitShade)"
          stroke="#963e44"
          strokeWidth="1.7"
        />
        <path
          d="M52 34q2-15 7-25"
          fill="none"
          stroke="#614835"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M56 23Q63 3 90 3c-4 15-18 25-34 20"
          fill="#598b56"
          stroke="#41754e"
          strokeWidth="1.4"
        />
        <path
          d="M18 54q0-10 9-12"
          fill="none"
          stroke="#ffd3a8"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </figure>
  );
}
