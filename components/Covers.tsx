// Illustrated project covers drawn in SVG — swap for real screenshots any time
// by putting images in /public/projects and rendering <img> instead.

import type { Project } from "@/lib/content";

function Erp() {
  const bars = [38, 62, 48, 80, 56, 92, 70, 104, 86, 118];
  return (
    <svg viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="erp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1352" />
          <stop offset="1" stopColor="#0f0820" />
        </linearGradient>
        <linearGradient id="erp-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c6a8ff" />
          <stop offset="1" stopColor="#7c4dff" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#erp-bg)" />
      <g transform="translate(70 56)">
        <rect width="500" height="300" rx="18" fill="#160b2c" stroke="#ffffff1a" />
        <rect width="110" height="300" rx="18" fill="#1c0f38" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x="20" y={34 + i * 38} width={i === 1 ? 70 : 56} height="10" rx="5" fill={i === 1 ? "#c6a8ff" : "#ffffff26"} />
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${132 + i * 120} 24)`}>
            <rect width="108" height="64" rx="12" fill="#ffffff0d" stroke="#ffffff14" />
            <rect x="14" y="16" width="40" height="7" rx="3.5" fill="#ffffff40" />
            <rect x="14" y="34" width={50 + i * 10} height="14" rx="5" fill={i === 0 ? "#c6a8ff" : "#ffffffb3"} />
          </g>
        ))}
        <g transform="translate(132 112)">
          <rect width="348" height="164" rx="12" fill="#ffffff08" stroke="#ffffff14" />
          {bars.map((h, i) => (
            <rect key={i} x={20 + i * 32} y={146 - h} width="18" height={h} rx="5" fill="url(#erp-bar)" />
          ))}
        </g>
      </g>
    </svg>
  );
}

function Cms() {
  return (
    <svg viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="640" height="400" fill="#efe7d6" />
      <g transform="translate(120 60)">
        <rect width="400" height="300" rx="14" fill="#fffaf0" stroke="#1a1426" strokeOpacity=".12" />
        <rect x="24" y="22" width="352" height="30" rx="8" fill="#1a1426" fillOpacity=".06" />
        {["B", "I", "U", "H1", "¶"].map((t, i) => (
          <text key={t} x={40 + i * 34} y="42" fontSize="13" fontFamily="Georgia" fontWeight="700" fill="#1a1426" fillOpacity=".6">{t}</text>
        ))}
        <text x="24" y="104" fontSize="34" fontFamily="Georgia" fill="#1a1426">Stories, edited</text>
        <text x="24" y="142" fontSize="34" fontFamily="Georgia" fontStyle="italic" fill="#6d3df2">beautifully.</text>
        {[176, 196, 216, 236, 256].map((y, i) => (
          <rect key={y} x="24" y={y} width={i === 4 ? 180 : 330 - (i % 2) * 40} height="8" rx="4" fill="#1a1426" fillOpacity=".14" />
        ))}
        <rect x="206" y="252" width="2" height="16" fill="#6d3df2" />
      </g>
    </svg>
  );
}

function Gold() {
  return (
    <svg viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="g-bg" cx=".5" cy=".45" r=".75">
          <stop offset="0" stopColor="#3a2a12" />
          <stop offset="1" stopColor="#0d0904" />
        </radialGradient>
        <linearGradient id="g-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe7a3" />
          <stop offset=".5" stopColor="#d4a440" />
          <stop offset="1" stopColor="#7a5414" />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g-bg)" />
      {[150, 115, 80].map((r, i) => (
        <circle key={r} cx="320" cy="200" r={r} fill="none" stroke="url(#g-ring)" strokeWidth={i === 2 ? 14 : 2} strokeOpacity={i === 2 ? 1 : 0.5} />
      ))}
      <circle cx="320" cy="200" r="44" fill="url(#g-ring)" opacity=".9" />
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <circle key={i} cx={(320 + Math.cos(a) * 185).toFixed(2)} cy={(200 + Math.sin(a) * 185).toFixed(2)} r={i % 3 ? 1.5 : 3} fill="#ffe7a3" opacity=".6" />;
      })}
    </svg>
  );
}

function MapCover() {
  return (
    <svg viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="640" height="400" fill="#0e2a1f" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path
          key={i}
          d={`M-20 ${70 + i * 34} C 120 ${30 + i * 36}, 220 ${130 + i * 30}, 340 ${80 + i * 34} S 560 ${40 + i * 38}, 680 ${100 + i * 32}`}
          fill="none"
          stroke="#7fe3a6"
          strokeOpacity={0.12 + (i % 3) * 0.08}
          strokeWidth="1.5"
        />
      ))}
      {[[180, 150], [420, 120], [330, 260], [520, 290]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="18" fill="#7fe3a6" opacity=".18" />
          <circle r="6" fill="#d8ffe6" />
        </g>
      ))}
      <path d="M180 150 Q 300 110 420 120 T 330 260 T 520 290" fill="none" stroke="#d8ffe6" strokeDasharray="4 8" strokeWidth="2" />
    </svg>
  );
}

function Brew() {
  return (
    <svg viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="640" height="400" fill="#2b170d" />
      <circle cx="470" cy="80" r="160" fill="#e98a3c" opacity=".18" />
      <g transform="translate(250 90)">
        <path d="M0 40 h140 l-14 170 a20 20 0 0 1 -20 18 h-72 a20 20 0 0 1 -20 -18 z" fill="#f2e4cf" />
        <path d="M140 80 h18 a26 26 0 0 1 0 52 h-24" fill="none" stroke="#f2e4cf" strokeWidth="12" />
        <rect x="-8" y="24" width="156" height="22" rx="8" fill="#d9c4a5" />
        <rect x="8" y="110" width="124" height="44" fill="#e98a3c" />
        <text x="70" y="139" textAnchor="middle" fontSize="16" fontFamily="Georgia" fontStyle="italic" fill="#2b170d">monks</text>
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${40 + i * 30} 10 q 10 -18 0 -36 q -10 -18 0 -36`} fill="none" stroke="#f2e4cf" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

export default function Cover({ kind }: { kind: Project["cover"] }) {
  switch (kind) {
    case "erp": return <Erp />;
    case "cms": return <Cms />;
    case "gold": return <Gold />;
    case "map": return <MapCover />;
    case "brew": return <Brew />;
  }
}
