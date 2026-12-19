// The BrowserWindow opens before the local HTTP services are available.
// Keep this first paint self-contained, with no script, external font or timer.
export const startupBackground = '#fbfaf7';

function text(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const artwork = `<svg class="art" viewBox="0 0 240 204" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="shadow">
      <stop stop-color="#503824" stop-opacity=".14"/>
      <stop offset="1" stop-color="#503824" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="focus"><circle class="scan" cx="144" cy="116" r="24"/></clipPath>
    <path id="lines" d="M93 84H146 M93 96H135 M93 108H148 M93 120H137 M93 132H125"/>
  </defs>
  <ellipse cx="120" cy="177" rx="94" ry="11" fill="url(#shadow)"/>
  <g class="paper back">
    <rect x="68" y="37" width="96" height="126" rx="10" fill="#eee9e0" stroke="#d8d1c5"/>
    <path d="M81 63H114M81 74H123M81 85H109" stroke="#c8c1b6" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="paper middle">
    <rect x="76" y="37" width="96" height="126" rx="10" fill="#f6ded3" stroke="#e3b49f"/>
    <path d="M151 63H159M151 74H159M151 85H159" stroke="#d3947d" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="paper front">
    <rect x="71" y="28" width="98" height="132" rx="10" fill="#503824" opacity=".065"/>
    <rect x="71" y="25" width="98" height="132" rx="10" fill="white" stroke="#d9d1c5" stroke-width="1.4"/>
    <path fill="#bc3f24" fill-rule="evenodd" transform="translate(88 39) scale(.5)" d="M36 8H56V36C56 49 47 56 32 56C19 56 9 50 8 40H24C24 44 27 46 32 46C35 46 36 44 36 40V8ZM46 18a6 6 0 1 0 0 12a6 6 0 0 0 0-12Z"/>
    <path d="M126 50H147" stroke="#3d4041" stroke-width="4" stroke-linecap="round"/>
    <path d="M126 60H140" stroke="#b3aca4" stroke-width="3" stroke-linecap="round"/>
    <use href="#lines" stroke="#d6d2ca" stroke-width="4" stroke-linecap="round"/>
    <use href="#lines" clip-path="url(#focus)" stroke="#bc3f24" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g class="scan">
    <path d="M162 134L184 156" stroke="white" stroke-width="14" stroke-linecap="round"/>
    <path d="M162 134L184 156" stroke="#922e18" stroke-width="9" stroke-linecap="round"/>
    <circle cx="144" cy="116" r="27" fill="#bc3f24" fill-opacity=".05" stroke="white" stroke-width="10"/>
    <circle cx="144" cy="116" r="27" fill="none" stroke="#bc3f24" stroke-width="5.5"/>
    <path d="M128 108Q132 100 141 99" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;

const styles = `
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 32px; background: ${startupBackground}; color: #191c1f; font: 15px/1.6 "Segoe UI", "Microsoft YaHei", sans-serif; }
  main { text-align: center; margin-bottom: 5vh; max-width: 100%; }
  .art { width: clamp(164px, 27vh, 224px); display: block; margin: 0 auto 10px; overflow: visible; }
  .paper { transform-origin: 120px 151px }
  .back { transform: rotate(-13deg) }
  .middle { transform: rotate(13deg) }
  h1 { margin: 0; font-size: 32px; font-weight: 680; line-height: 1.2; letter-spacing: -1.25px; }
  p { margin: 12px 0 0; color: #555957; }
  .status { position: relative; display: inline-block; margin-inline: 20px; font-size: 14px; letter-spacing: .015em; }
  .dots { position: absolute; left: 100%; bottom: .43em; display: flex; gap: 3px; padding-left: 4px; }
  i { width: 3px; height: 3px; background: currentColor; border-radius: 50%; }
  footer { position: absolute; bottom: 26px; font: 12px/1.4 Consolas, monospace; letter-spacing: .08em; color: #74716b; }
  .failure { width: min(100%, 440px); text-align: left; }
  .failure h1 { font-size: 24px; letter-spacing: -.025em; }
  code { display: inline-block; font-size: 13px; padding: 4px 8px; border-radius: 5px; background: #f6e9e2; color: #8f2d16; overflow-wrap: anywhere; }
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
