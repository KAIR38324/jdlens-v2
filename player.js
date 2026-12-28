'use strict';
const byId = id => document.getElementById(id);
const film = document.querySelector('video');
const player = byId('cinema');
const seek = byId('seek');
const list = byId('list');
const english = new URLSearchParams(location.search).get('lang') === 'en';
const t = (zh, en) => english ? en : zh;
const chapters = [
  [0, '省下的 18 分钟', 'The missing 18 minutes'],
  [8, '工作台与简历母版', 'The master résumé'],
  [30, '保存岗位与查看画像', 'The job description'],
  [38, '匹配与改写证据', 'Match and review'],
  [60, '导出 PDF', 'Export a PDF'],
  [64, '关联投递与看板跟进', 'Track applications'],
  [81, '日历与统计', 'Calendar and insights'],
  [86, '题库与自我介绍', 'Practice questions'],
  [98, '模拟面试与复盘', 'Mock interview'],
  [109, '再答一次', 'Try again'],
  [112, '本地备份', 'Back up locally'],
  [116, 'JDLens', 'JDLens']
];
if (english) {
  document.documentElement.lang = 'en';
  document.title = 'JDLens · Make your experience count.';
  byId('repo-label').textContent = 'View project';
  byId('headline').textContent = 'Make your experience count.';
  byId('subline').textContent = 'Product film · Sample data · Chinese captions';
  byId('chapters-label').textContent = 'Chapters';
  byId('enable-label').textContent = 'Sound on';
  byId('original').textContent = 'Open MP4';
  byId('captions').textContent = 'Download Chinese subtitles';
  list.setAttribute('aria-label', 'Film chapters');
  film.setAttribute('aria-label', 'JDLens product film with music and Chinese captions');
}
function label(id, value) {
  byId(id).setAttribute('aria-label', value);
  byId(id).title = value;
}
const clock = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
let lastChapter = -1;
let manualMute = false;
let intent = 0;
function sync() {
  const time = film.currentTime;
  const length = Number.isFinite(film.duration) ? film.duration : 120;
  seek.max = String(length);
  seek.value = String(time);
  byId('progress').style.width = 100 * time / length + '%';
  byId('time').textContent = clock(time);
  seek.setAttribute('aria-valuetext', clock(time) + ' / ' + clock(length));
  const chapter = chapters.reduce((active, item, i) => time >= item[0] ? i : active, 0);
  if (chapter !== lastChapter) {
    if (lastChapter >= 0) list.children[lastChapter].removeAttribute('aria-current');
    list.children[chapter].setAttribute('aria-current', 'true');
    lastChapter = chapter;
  }
}
function controls() {
  const paused = film.paused || film.ended;
  byId('tap').hidden = !paused;
  byId('play-icon').toggleAttribute('hidden', !paused);
  byId('pause-icon').toggleAttribute('hidden', paused);
  byId('on-icon').toggleAttribute('hidden', film.muted);
  byId('off-icon').toggleAttribute('hidden', !film.muted);
  byId('enable').hidden = paused || !film.muted || manualMute;
  label('sound', film.muted ? t('开启声音', 'Unmute') : t('静音', 'Mute'));
  const action = film.ended ? t('重新播放', 'Replay') : paused ? t('播放', 'Play') : t('暂停', 'Pause');
  label('play', action);
  label('tap', action);
  label('full', document.fullscreenElement ? t('退出全屏', 'Exit fullscreen') : t('全屏', 'Fullscreen'));
}
function error() {
  byId('error').hidden = false;
  byId('error').textContent = t('影片暂时无法载入，请尝试下方的原片链接。', 'Could not load the film. Try the MP4 link below.');
  controls();
}
async function start(automatic = false) {
  const ticket = ++intent;
  if (film.ended) film.currentTime = 0;
  try {
    await film.play();
  } catch (e) {
    if (ticket !== intent || e.name === 'AbortError') return;
    if (automatic && e.name === 'NotAllowedError') {
      // Browsers that require a gesture for audio can still start the picture.
      film.muted = true;
      try { await film.play(); }
      catch (silentError) {
        if (silentError.name !== 'NotAllowedError' && silentError.name !== 'AbortError') error();
      }
    } else if (e.name !== 'NotAllowedError') error();
  }
  controls();
}
function toggle() {
  if (film.paused || film.ended) void start();
  else { intent++; film.pause(); }
}
function sound() {
  film.muted = !film.muted;
  manualMute = film.muted;
  controls();
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (player.requestFullscreen && document.fullscreenEnabled) await player.requestFullscreen();
    else film.webkitEnterFullscreen?.();
  } catch {
    if (film.webkitSupportsFullscreen) film.webkitEnterFullscreen();
  }
  controls();
}
for (const [seconds, zh, en] of chapters) {
  const button = document.createElement('button');
  const stamp = document.createElement('time');
  stamp.dateTime = 'PT' + seconds + 'S';
  stamp.textContent = clock(seconds);
  button.append(stamp, t(zh, en));
  button.addEventListener('click', () => {
    film.currentTime = seconds;
    sync();
    void start();
    if (player.getBoundingClientRect().top < 0) player.scrollIntoView({ block: 'center' });
  });
  list.append(button);
}
byId('chapters').addEventListener('click', () => {
  list.hidden = !list.hidden;
  byId('chapters').setAttribute('aria-expanded', String(!list.hidden));
  if (!list.hidden) byId('chapters').scrollIntoView({ block: 'nearest' });
});
for (const name of ['timeupdate', 'loadedmetadata', 'seeked']) film.addEventListener(name, sync);
for (const name of ['pause', 'play', 'ended', 'volumechange']) film.addEventListener(name, controls);
film.addEventListener('error', error);
film.addEventListener('playing', () => { byId('error').hidden = true; controls(); });
film.addEventListener('click', toggle);
byId('play').addEventListener('click', toggle);
byId('tap').addEventListener('click', () => {
  if (!manualMute) film.muted = false;
  void start();
});
byId('sound').addEventListener('click', sound);
byId('enable').addEventListener('click', sound);
byId('full').addEventListener('click', full);
document.addEventListener('fullscreenchange', controls);
seek.addEventListener('input', () => { film.currentTime = Number(seek.value); sync(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,button,a') || e.repeat) return;
  const skip = seconds => { film.currentTime = Math.max(0, Math.min(film.duration || 120, film.currentTime + seconds)); };
  const action = { ' ': toggle, k: toggle, f: full, m: sound, arrowleft: () => skip(-5), arrowright: () => skip(5) }[e.key.toLowerCase()];
  if (action) { e.preventDefault(); action(); }
});
label('seek', t('播放进度', 'Seek'));
if (!document.fullscreenEnabled && !film.webkitEnterFullscreen) byId('full').hidden = true;
sync();
controls();
film.controls = false;
document.querySelector('.controls').hidden = false;
byId('chapters').hidden = false;
if (matchMedia('(max-width: 615px) and (min-height: 640px)').matches) {
  list.hidden = false;
  byId('chapters').setAttribute('aria-expanded', 'true');
}
if (film.error) error();
else void start(true);
