import React from "react";

export function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0 0 760 640"
      role="img"
      aria-label="A glowing Chanukah menorah beside wrapped gifts on a midnight-blue table"
    >
      <defs>
        <radialGradient id="moon">
          <stop stopColor="#456fa4" stopOpacity=".50" />
          <stop offset="1" stopColor="#254474" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="glow">
          <stop stopColor="#fcca81" stopOpacity=".54" />
          <stop offset="1" stopColor="#fcca81" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="silver" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#6b88ae" />
          <stop offset=".47" stopColor="#d9e8f5" />
          <stop offset="1" stopColor="#7698bd" />
        </linearGradient>
        <linearGradient id="gift" x2="1" y2="1">
          <stop stopColor="#4e76a1" />
          <stop offset="1" stopColor="#1f4578" />
        </linearGradient>
        <linearGradient id="paper" x2="1" y2="1">
          <stop stopColor="#e6ebec" />
          <stop offset="1" stopColor="#99adcb" />
        </linearGradient>
        <linearGradient id="table" x2="0" y2="1">
          <stop stopColor="#172f55" />
          <stop offset="1" stopColor="#0d1b34" />
        </linearGradient>
        <filter id="blur">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <pattern
          id="paperDots"
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M9 4v4M7 6h4"
            stroke="#dae6f0"
            strokeOpacity=".25"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <path fill="#111f3b" d="M0 0h760v640H0z" />
      <ellipse cx="402" cy="285" rx="363" ry="344" fill="url(#moon)" />
      <path
        d="M148 487V302a229 229 0 0 1 458 0v185"
        fill="none"
        stroke="#adbedb"
        strokeOpacity=".20"
        strokeWidth="2"
      />
      <path
        d="M162 480V304a215 215 0 0 1 430 0v176"
        fill="none"
        stroke="#adbedb"
        strokeOpacity=".10"
      />
      <g fill="#a3bcdd">
        <circle cx="113" cy="175" r="1.5" />
        <circle cx="658" cy="142" r="2" />
        <circle cx="108" cy="330" r="1.5" />
        <circle cx="650" cy="334" r="2" />
        <circle cx="223" cy="197" r="1.5" />
        <circle cx="543" cy="162" r="1.7" />
        <circle cx="263" cy="120" r="1" />
        <circle cx="599" cy="239" r="1.4" />
        <circle cx="193" cy="281" r="1" />
        <circle cx="680" cy="263" r="1.1" />
        <circle cx="292" cy="158" r="1.7" />
        <circle cx="460" cy="120" r="1.4" />
      </g>
      <g fill="none" stroke="#f1c483" strokeWidth="1.5">
        <path d="M170 121v22m-11-11h22M598 114v20m-10-10h20M667 216v12m-6-6h12M97 246v12m-6-6h12M522 98v10m-5-5h10M376 126v14m-7-7h14" />
      </g>
      <path fill="url(#table)" d="M0 474h760v166H0z" />
      <path d="M0 474h760" stroke="#7c9fc0" strokeOpacity=".36" />
      <ellipse
        cx="384"
        cy="495"
        rx="266"
        ry="29"
        fill="#08152c"
        opacity=".7"
        filter="url(#blur)"
      />
      <g
        fill="none"
        stroke="url(#silver)"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <path d="M380 203v268" />
        <path d="M211 277v29c0 85 77 128 169 128s169-43 169-128v-29" />
        <path d="M253 278v23c0 66 56 106 127 106s127-40 127-106v-23" />
        <path d="M295 277v24c0 48 37 77 85 77s85-29 85-77v-24" />
        <path d="M337 278v24c0 29 20 48 43 48s43-19 43-48v-24" />
      </g>
      <path
        d="M380 449c0 22-21 33-51 34h102c-30-1-51-12-51-34Z"
        fill="url(#silver)"
      />
      <path
        d="M321 488h118"
        stroke="#b6d0e5"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[211, 253, 295, 337, 380, 423, 465, 507, 549].map((x) => {
        const y = x === 380 ? 180 : 236;
        return (
          <g key={x}>
            <circle cx={x} cy={y - 4} r="42" fill="url(#glow)" />
            <rect
              x={x - 4}
              y={y + 7}
              width="8"
              height="38"
              rx="2"
              fill="#dbe6ee"
            />
            <path
              d={
                "M" +
                x +
                " " +
                (y + 5) +
                "c-10 0-7-10 1-20-2 9 7 11 4 17-1 2-3 3-5 3z"
              }
              fill="#ffcf88"
            />
            <path
              d={"M" + x + " " + (y + 3) + "c-4 0-3-4 0-8 0 4 3 5 2 7l-2 1z"}
              fill="#fff2be"
            />
            <path
              d={"M" + (x - 10) + " " + (y + 44) + "h20"}
              stroke="#c5d8e8"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <g transform="translate(118 430) rotate(-5)">
        <rect x="0" y="28" width="116" height="76" rx="4" fill="url(#gift)" />
        <rect
          x="0"
          y="28"
          width="116"
          height="76"
          rx="4"
          fill="url(#paperDots)"
        />
        <rect x="-5" y="21" width="126" height="19" rx="3" fill="#7897b9" />
        <path d="M57 25v79" stroke="#e8bc80" strokeWidth="14" />
        <path
          d="M56 25C36 25 29 14 34 8 41 1 50 12 57 25c8-15 17-24 24-16 4 7-5 15-25 16z"
          fill="none"
          stroke="#efc68a"
          strokeWidth="3"
        />
      </g>
      <g transform="translate(551 445) rotate(6)">
        <rect x="0" y="20" width="96" height="60" rx="4" fill="url(#paper)" />
        <rect x="-4" y="16" width="104" height="16" rx="3" fill="#d3deec" />
        <path d="M48 20v60" stroke="#355a89" strokeWidth="12" />
        <path
          d="M48 19C31 21 23 12 28 6c5-4 14 3 20 13 5-10 15-17 20-13 5 6-3 15-20 13z"
          fill="none"
          stroke="#456991"
          strokeWidth="3"
        />
      </g>
      <g fill="#c4a16e" opacity=".73">
        <ellipse cx="266" cy="534" rx="10" ry="3" />
        <ellipse cx="281" cy="543" rx="8" ry="2.5" />
        <ellipse cx="513" cy="523" rx="9" ry="3" />
        <ellipse cx="507" cy="533" rx="7" ry="2" />
      </g>
      <path
        d="M283 554c43 10 141 10 188 0"
        fill="none"
        stroke="#6080a5"
        strokeOpacity=".22"
      />
    </svg>
  );
}
