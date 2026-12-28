/**
 * JDLens colour artwork. Each composition is self-contained so it can also be
 * exported as a standalone SVG. No remote images, user photos or example text.
 */
export const illustrationNames = ["desk", "resume", "job", "match", "applications", "interview", "search", "backup"] as const;
export type IllustrationName = (typeof illustrationNames)[number];

const paint = {
  ink: "#242529", muted: "#adb6b3", paper: "#ffffff", ivory: "#fff6e6",
  vermilion: "#bc3f24", coral: "#f47751", apricot: "#ffbd94", sand: "#ffdfc7",
  honey: "#ffc45e", petrol: "#34586e", teal: "#0f766e", mint: "#a7dfcd",
} as const;

function Spark({ x, y, r, fill = paint.ink }: {
  x: number; y: number; r: number; fill?: string;
}) {
  return <path transform={`translate(${x} ${y}) scale(${r / 10})`} fill={fill}
    d="M0-10Q1.7-1.6 10 0 1.7 1.6 0 10-1.7 1.6-10 0-1.7-1.6 0-10" />;
}

function Portrait() {
  return <g>
    <circle r="18" fill={paint.mint} />
    <path fill={paint.ink} d="M-14 11q2-4 9-5V2c-9-6-2-18 7-15 10-3 13 9 6 13l2 8q4 2 4 3a18 18 0 0 1-28 0" />
    <path fill={paint.apricot} d="M-5-5Q0-5 3-10q1 6 5 6L7 0Q6 4 3 4v4H-4V3q-3-1-3-5l2-.2Z" />
    <path fill={paint.coral} d="M-14 11q4-4 10-5 4 4 7 0 7 1 11 5a18 18 0 0 1-28 0" />
    <circle cx="4" cy="-2" r=".9" fill={paint.ink} />
    <circle cx="-.8" cy="-2" r=".9" fill={paint.ink} />
  </g>;
}

function Sheet({ color = paint.paper }: { color?: string }) {
  return <g>
    <rect x="0" y="0" width="92" height="116" rx="8" fill={color} />
    <g transform="translate(28 30)"><Portrait /></g>
    <rect x="52" y="19" width="29" height="6" rx="3" fill={paint.ink} />
    <rect x="52" y="31" width="19" height="4" rx="2" fill={paint.coral} />
    <rect x="12" y="60" width="68" height="5" rx="2.5" fill={paint.petrol} />
    <rect x="12" y="71" width="54" height="5" rx="2.5" fill={paint.muted} />
    <rect x="12" y="87" width="60" height="5" rx="2.5" fill={paint.petrol} />
    <rect x="12" y="98" width="46" height="5" rx="2.5" fill={paint.muted} />
  </g>;
}

function Lens({ check = false }: { check?: boolean }) {
  return <g>
    <path d="M16 16 48 48" stroke={paint.ink} strokeWidth="12" strokeLinecap="round" />
    <path d="M29 29 48 48" stroke={paint.vermilion} strokeWidth="14" strokeLinecap="round" />
    <path d="M30 26 49 45" stroke={paint.coral} strokeWidth="5" strokeLinecap="round" />
    <circle r="31" fill={paint.ink} /><circle r="24" fill={paint.mint} />
    <path d="M-17-6Q-14-15-6-17" stroke={paint.paper} strokeWidth="4" strokeLinecap="round" />
    {check && <path d="m-10 0 7 7L12-8" stroke={paint.teal} strokeWidth="6"
      strokeLinecap="round" strokeLinejoin="round" />}
  </g>;
}

function Pencil() {
  return <g transform="rotate(30)">
    <rect x="-6" y="-41" width="12" height="73" rx="4" fill={paint.coral} />
    <path d="M0-30h6v58H0z" fill={paint.vermilion} />
    <path d="M-6-33H6v6H-6Z" fill={paint.ink} />
    <path d="M-6 28H6L0 44Z" fill={paint.honey} /><path d="M-2.5 37h5L0 44Z" fill={paint.ink} />
  </g>;
}

function Desk() {
  return <>
    <g data-art="back">
      <path fill={paint.apricot} d="M54 161a52 52 0 0 1 8-89C98 55 102 5 177 11c65 5 56 54 98 61 61 11 61 87-12 97-62 8-179 24-209-8" />
      <circle cx="76" cy="129" r="42" fill={paint.honey} />
      <circle cx="265" cy="82" r="34" fill={paint.coral} />
      <Spark x={57} y={52} r={12} /><Spark x={289} y={28} r={9} fill={paint.vermilion} />
      <circle cx="34" cy="77" r="4" fill={paint.teal} /><circle cx="307" cy="134" r="5" fill={paint.teal} />
    </g>
    <g data-art="sheet" transform="translate(109 30) rotate(-9) scale(1.25)">
      <rect x="-7" y="-6" width="106" height="129" rx="12" fill={paint.petrol} />
      <rect x="2" y="2" width="92" height="116" rx="8" fill={paint.muted} />
      <Sheet />
      <path d="M30-5q0-4 4-4h8a5 5 0 0 1 10 0h7q4 0 4 4V4H30Z" fill={paint.ink} />
      <circle cx="47" cy="-9" r="2" fill={paint.paper} />
      <path d="M59 47h21" stroke={paint.honey} strokeWidth="5" strokeLinecap="round" />
    </g>
    <g data-art="front">
      <g transform="translate(83 117) rotate(-5) scale(1.3)"><Pencil /></g>
      <g data-art="lens"><g transform="translate(210 95) scale(1.45)"><Lens check /></g></g>
      <Spark x={267} y={62} r={13} fill={paint.ivory} />
      <Spark x={107} y={172} r={11} fill={paint.paper} />
      <path d="M224 34l3-16m9 21 11-14m-2 21 14-4" stroke={paint.ink} strokeWidth="4.5" strokeLinecap="round" />
    </g>
  </>;
}

function Subject({ name }: { name: Exclude<IllustrationName, "desk"> }) {
  switch (name) {
    case "resume":
      return <>
        <rect x="38" y="17" width="84" height="95" rx="9" fill={paint.coral} transform="rotate(8 80 65)" />
        <g transform="translate(34 20) rotate(-7) scale(.88)"><Sheet color={paint.ivory} /></g>
        <g transform="translate(123 76)"><Pencil /></g>
      </>;
    case "job":
      return <>
        <path d="M58 43V32q0-9 9-9h26q9 0 9 9v11" stroke={paint.ink} strokeWidth="8" />
        <rect x="25" y="40" width="110" height="68" rx="10" fill={paint.vermilion} />
        <path d="M25 51q0-11 11-11h88q11 0 11 11v14q-55 26-110 0Z" fill={paint.coral} />
        <rect x="70" y="66" width="20" height="21" rx="5" fill={paint.honey} />
        <path d="M68 97h24" stroke={paint.paper} strokeWidth="4" strokeLinecap="round" />
      </>;
    case "match":
      return <>
        <g transform="translate(24 30) rotate(-9) scale(.78)"><Sheet color={paint.ivory} /></g>
        <g transform="translate(95 57)"><Lens check /></g>
      </>;
    case "applications":
      return <>
        <rect x="24" y="25" width="112" height="85" rx="12" fill={paint.ivory} />
        <path d="M24 40q0-15 13-15h86q13 0 13 15v8H24Z" fill={paint.coral} />
        <path d="M49 18v14m62-14v14" stroke={paint.ink} strokeWidth="7" strokeLinecap="round" />
        <path d="M46 65h11m16 0h11m16 0h11M46 88h11m16 0h7" stroke={paint.muted} strokeWidth="8" strokeLinecap="round" />
        <circle cx="115" cy="90" r="25" fill={paint.teal} />
        <path d="m105 90 7 7 13-15" stroke={paint.paper} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>;
    case "interview":
      return <>
        <path fill={paint.teal} d="M53 23h61q19 0 19 19v26q0 13-13 16v15L99 84H53q-18 0-18-17V40q0-17 18-17" />
        <path d="M68 37h39m-22 11h23" stroke={paint.mint} strokeWidth="5" strokeLinecap="round" />
        <path fill={paint.ivory} d="M36 49h43q18 0 18 17v16q0 17-18 17H54l-22 14V98Q19 95 19 82V66q0-17 17-17" />
        {[39, 58, 77].map(x => <circle key={x} cx={x} cy="74" r="5" fill={paint.coral} />)}
      </>;
    case "search":
      return <>
        <rect x="22" y="30" width="98" height="69" rx="8" fill={paint.paper} transform="rotate(-6 70 62)" />
        <path d="M38 51l36-4m-34 19 39-4m-37 19 25-3" stroke={paint.muted} strokeWidth="6" strokeLinecap="round" />
        <g transform="translate(90 56)"><Lens /></g>
      </>;
    case "backup":
      return <>
        <path d="M26 44q0-8 8-8h29l10 9h55q7 0 7 7v45H26Z" fill={paint.vermilion} />
        <g transform="translate(55 19) rotate(7) scale(.65)"><Sheet color={paint.ivory} /></g>
        <path d="M16 65q-1-7 7-7h89q8 0 9 7l7 32q2 9-9 9H35q-9 0-11-9Z" fill={paint.honey} />
        <path d="m59 81 10 9 18-19" stroke={paint.ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>;
  }
}

export function DeskIllustration({ name }: { name: IllustrationName }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="jd-illustration" data-illustration={name}
      viewBox={name === "desk" ? "0 0 340 196" : "0 0 160 130"}
      aria-hidden="true" focusable="false" fill="none">
      {name === "desk" ? <Desk /> : <>
        <ellipse cx="81" cy="68" rx="69" ry="51" fill={name === "job" || name === "interview" ? paint.sand : paint.apricot} />
        <Subject name={name} />
        <Spark x={24} y={26} r={9} />
        <Spark x={135} y={33} r={6} fill={paint.vermilion} />
        <circle cx="15" cy="89" r="3" fill={paint.teal} />
      </>}
    </svg>
  );
}
