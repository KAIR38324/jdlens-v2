// The BrowserWindow opens before the local HTTP services are available.
// Keep this first paint self-contained, with no script, external font or timer.
export const startupBackground = '#f3f3f4';

function text(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const artwork = `<svg class="art" viewBox="0 0 240 204" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="focus"><circle class="scan" cx="144" cy="116" r="24"/></clipPath>
    <path id="lines" d="M93 84H146 M93 96H135 M93 108H148 M93 120H137 M93 132H125"/>
  </defs>
  <ellipse cx="119" cy="115" rx="101" ry="71" fill="#ffdfc7"/>
  <path fill="#242529" d="M39 37Q41 46 50 48Q41 50 39 59Q37 50 28 48Q37 46 39 37"/>
  <path fill="#bc3f24" d="M196 19Q197 26 204 27Q197 28 196 35Q195 28 188 27Q195 26 196 19"/>
  <circle cx="22" cy="142" r="4" fill="#0f766e"/>
  <circle cx="211" cy="72" r="5" fill="#f47751"/>
  <g class="paper back">
    <rect x="68" y="37" width="96" height="126" rx="12" fill="#ffc45e"/>
    <path d="M81 63H114M81 74H123M81 85H109" stroke="#bc3f24" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="paper middle">
    <rect x="76" y="37" width="96" height="126" rx="12" fill="#f47751"/>
    <path d="M151 63H159M151 74H159M151 85H159" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="paper front">
    <rect x="71" y="25" width="98" height="132" rx="12" fill="white"/>
    <path fill="#bc3f24" fill-rule="evenodd" transform="translate(88 39) scale(.5)" d="M36 8H56V36C56 49 47 56 32 56C19 56 9 50 8 40H24C24 44 27 46 32 46C35 46 36 44 36 40V8ZM46 18a6 6 0 1 0 0 12a6 6 0 0 0 0-12Z"/>
    <path d="M126 50H147" stroke="#242529" stroke-width="4" stroke-linecap="round"/>
    <path d="M126 60H140" stroke="#adb6b3" stroke-width="3" stroke-linecap="round"/>
    <use href="#lines" stroke="#c4cecb" stroke-width="4" stroke-linecap="round"/>
    <use href="#lines" clip-path="url(#focus)" stroke="#0f766e" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g class="scan">
    <path d="M162 134L187 159" stroke="#242529" stroke-width="13" stroke-linecap="round"/>
    <circle cx="144" cy="116" r="27" fill="#a7dfcd" fill-opacity=".38" stroke="#242529" stroke-width="6.5"/>
    <path d="M128 108Q132 100 141 99" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;

const styles = `
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 32px; background: ${startupBackground}; color: #191c1f; font: 15px/1.6 "Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", sans-serif; }
  main { text-align: center; margin-bottom: 5vh; max-width: 100%; }
  .art { width: clamp(164px, 27vh, 224px); display: block; margin: 0 auto 10px; overflow: visible; }
  .paper { transform-origin: 120px 151px }
  .back { transform: rotate(-13deg) }
  .middle { transform: rotate(13deg) }
  h1 { margin: 0; font-size: 32px; font-weight: 680; line-height: 1.2; letter-spacing: -1.25px; }
  p { margin: 12px 0 0; color: #4a4f54; }
  .status { position: relative; display: inline-block; margin-inline: 20px; font-size: 14px; letter-spacing: .015em; }
  .dots { position: absolute; left: 100%; bottom: .43em; display: flex; gap: 3px; padding-left: 4px; }
  i { width: 3px; height: 3px; background: currentColor; border-radius: 50%; }
  footer { position: absolute; bottom: 26px; font: 12px/1.4 Consolas, monospace; letter-spacing: .08em; color: #565b62; }
  .failure { width: min(100%, 476px); text-align: left; padding: 28px; border-radius: 18px; background: white; }
  .failure h1 { font-size: 24px; letter-spacing: -.025em; }
  code { display: inline-block; font-size: 13px; padding: 4px 8px; border-radius: 7px; background: #ffe9df; color: #8f2d16; overflow-wrap: anywhere; }
  @media (max-height: 460px) { footer { position: static } main { margin-bottom: 16px } }
  @media screen and (prefers-reduced-motion: no-preference) {
    .art { animation: arrive 440ms cubic-bezier(.16,1,.3,1) both; transform-origin: 50% 75%; }
    .back, .middle { animation: open 620ms cubic-bezier(.22,1.14,.38,1) backwards; }
    .scan { animation: read 3s cubic-bezier(.44,0,.26,1) 220ms infinite; }
    .dots i { animation: dot 1260ms ease-in-out infinite; }
    .dots i:nth-child(2) { animation-delay: 140ms }
    .dots i:nth-child(3) { animation-delay: 280ms }
  }
  @keyframes arrive { from { transform: translateY(10px) scale(.9); opacity: .32 } }
  @keyframes open { from { transform: rotate(0deg) } }
  @keyframes read {
    0%, 100% { transform: translate(0,0) }
    32% { transform: translate(-27px,-24px) }
    56% { transform: translate(1px,-21px) }
    78% { transform: translate(-19px,4px) }
  }
  @keyframes dot { 0%, 60%, 100% { opacity: .38 } 30% { opacity: 1; transform: translateY(-2px) } }
`;

export function desktopPage(code: string, version: string): string {
  const contents = code === 'STARTING'
    ? `<main>${artwork}<h1>JDLens</h1>
        <p class="status" role="status">正在启动本机工作台<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span></p></main>`
    : `<main class="failure" role="alert"><h1>工作台暂时无法启动</h1>
        <p>已保存的资料仍保留在本机。</p>
        <p>错误代码 <code>${text(code)}</code></p>
        <p>${code === 'DESKTOP_PORT_IN_USE'
          ? '本机端口 31873 正被占用。请关闭占用该端口的应用后，重新打开 JDLens。不要删除本地资料。'
          : '请关闭应用后重新打开。如果持续失败，请保留资料并按安装说明重新安装。'}</p></main>`;
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>JDLens</title><style>${styles}</style></head>
    <body>${contents}<footer>v${text(version)}</footer></body></html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}
