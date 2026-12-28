import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,cp,readdir,lstat,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createDemoSeed, REFERENCE} from '../content/demo-seed.mjs';
import {DEMO_PATH, renderDemoPage} from './demo-page.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=join(root,'dist');
assert.equal(dirname(out),root);
async function noLinks(path){const s=await lstat(path).catch(e=>{if(e.code==='ENOENT')return null;throw e;});if(!s)return;assert.ok(!s.isSymbolicLink(),`Link rejected: ${path}`);if(s.isDirectory())for(const n of await readdir(path))await noLinks(join(path,n));}
for(let p=root;;){assert.ok(!(await lstat(p)).isSymbolicLink());const parent=dirname(p);if(parent===p)break;p=parent;}
await noLinks(out);await noLinks(join(root,'public'));
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await cp(join(root,'public'),out,{recursive:true});
const chapters=JSON.parse(await readFile(join(root,'content/chapters.json'),'utf8'));
const hosting=JSON.parse(await readFile(join(root,'.openai/hosting.json'),'utf8'));
assert.ok(hosting.project_id);
const origin=process.env.SITE_ORIGIN||'https://jdlens-guide.cometcocoa14.chatgpt.site';
const releaseBase='https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/';
const setup=releaseBase+'JDLens-2.0.0-alpha.2-x64-Setup.exe';
const extension=releaseBase+'JDLens-2.0.0-alpha.2-extension-guide.zip';
const checksum='106d7126754d8ef511ba9dcb2df51d46a62a154c2ec9ce45e56c3f6818536109';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inline=v=>esc(v).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
const badge=preview=>`<span class="badge ${preview?'preview':''}">${preview?'开发预览':'使用指南'}</span>`;
const icon='<img src="/assets/brand/jdlens.ico" width="28" height="28" alt="" aria-hidden="true">';
const arrow='<span aria-hidden="true">↗</span>';
const navigation = [
  ['/', '首页'], ['/guide/', '使用指南'], [DEMO_PATH, '投递演示'],
  ['/downloads/', '下载'], ['/updates/', '更新记录'],
];

function navLinks(links, active) {
  return links.map(([url, label]) =>
    `<a href="${url}" ${active === url ? 'aria-current="page"' : ''}>${label}</a>`).join('');
}

function header(active = '') {
  return `<a class="skip-link" href="#main">跳到正文</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/" aria-label="JDLens 首页">${icon}<span>JDLens<span class="brand-cn">求职校样台</span></span></a>
      <nav class="desktop-nav" aria-label="主导航">${navLinks(navigation, active)}</nav>
      <div class="header-actions">
        <button class="search-trigger" data-search-open aria-label="搜索教程"><span>搜索教程</span><kbd>Ctrl K</kbd></button>
        <a href="/guide/quickstart/" class="button compact header-start">开始使用</a>
        <button class="menu-toggle" aria-label="展开导航" aria-expanded="false" aria-controls="mobile-menu">菜单</button>
      </div>
    </div>
    <nav id="mobile-menu" class="mobile-menu" aria-label="移动导航" hidden>${navLinks([...navigation, ['/privacy/', '隐私说明']], active)}</nav>
  </header>`;
}
const issueUrl = "https://github.com/KAIR38324/jdlens-v2/issues";
const privateReportUrl = "https://github.com/KAIR38324/jdlens-v2/security/advisories/new";
function footer(){return `<footer class="site-footer"><a class="brand" href="/">${icon}<span>JDLens</span></a><p>整理真实经历，认真走好求职的每一步。</p><nav aria-label="页脚导航"><a href="/guide/">使用指南</a><a href="${DEMO_PATH}">投递演示</a><a href="/privacy/">隐私说明</a><a href="/privacy/#feedback">反馈与安全报告</a></nav><span class="footer-note">Windows 桌面预览，MIT 许可</span></footer>`;}
function dialogs(){return `<dialog id="search-dialog" class="search-dialog" aria-labelledby="search-heading"><div class="dialog-heading"><h2 id="search-heading">搜索使用指南</h2><form method="dialog"><button class="text-button" aria-label="关闭搜索">关闭 <kbd>Esc</kbd></button></form></div><label class="sr-only" for="guide-search">搜索关键词</label><input id="guide-search" type="search" placeholder="试试：导入、母版、超时、备份…" autocomplete="off"><p id="search-status" class="muted" role="status">输入关键词，快速找到操作步骤。</p><div id="search-results" class="search-results"></div></dialog><dialog id="image-dialog" class="image-dialog" aria-label="截图大图"><form method="dialog"><button class="button" aria-label="关闭图片">关闭大图 <kbd>Esc</kbd></button></form><p id="image-caption"></p></dialog>`;}
function layout({title,description,path,body,active='',article=false,demo=false}){return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · JDLens</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#fbfaf7"><link rel="icon" href="/assets/brand/jdlens.ico"><link rel="canonical" href="${esc(origin+path)}"><meta property="og:title" content="${esc(title)} · JDLens"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${article?'article':'website'}"><meta property="og:url" content="${esc(origin+path)}"><meta property="og:image" content="${origin}/assets/guide/00-workbench.png"><link rel="stylesheet" href="/assets/site.css"><script type="module" src="/assets/site.js"></script>${demo ? '<link rel="stylesheet" href="../../assets/demo.css"><script type="module" src="/assets/demo.js"></script>' : ''}</head><body>${header(active)}${body}${footer()}${dialogs()}</body></html>`;}
const pages=[];
async function emit(path,title,description,body,options={}){const file=path==='/'?'index.html':path==='/404.html'?'404.html':path.replace(/^\//,'')+'index.html';await mkdir(dirname(join(out,file)),{recursive:true});await writeFile(join(out,file),layout({title,description,path,body,...options}));pages.push({path,title,description});}
const find=slug=>chapters.find(c=>c.slug===slug);
function guideCard(c,i){return `<a class="guide-card" href="/guide/${c.slug}/"><div class="card-meta"><span>${String(i+1).padStart(2,'0')}</span>${c.preview?badge(true):'<span>'+c.steps.length+' 个步骤</span>'}</div><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p><span class="card-arrow" aria-hidden="true">→</span></a>`;}
const startTiles=[['import-pdf','已有 PDF 或 Word 简历','从现有文档开始，校对后建立母版。'],['create-master','从零整理自己的经历','一步步填写，建立完整的事实资料库。'],['extension','从招聘网页保存职位','配对浏览器扩展，确认后送入 JD 库。']];
await emit('/','求职的每一步，都有章可循','JDLens 是本地优先的求职工作台。从整理母版、制作简历，到职位匹配、投递与面试，跟着图文指南逐步完成。',`<main id="main"><section class="hero shell"><div class="eyebrow"><span class="tiny-dot"></span> LOCAL FIRST · 求职校样台</div><div class="hero-heading"><h1>把经历写清楚。<br>把求职<span class="accent">向前推进。</span></h1><div class="hero-side"><p>从第一份母版开始，<br>到下一次面试。<br>让每一步，都有据可循。</p><a class="button" href="/guide/quickstart/">从这里开始 <span aria-hidden="true">→</span></a><a class="quiet-link" href="/downloads/">下载 Windows 预览版 ${arrow}</a></div></div><div class="hero-bottom"><span>简历 · 职位 · 匹配 · 投递 · 面试</span><span>公开版本 <strong>2.0.0-alpha.2</strong></span></div><figure class="hero-workbench"><div class="window-bar"><span class="window-dots" aria-hidden="true">● ● ●</span><span>JDLens / 简历编辑工作台</span><span>开发预览</span></div><img src="/assets/guide/editor-1.png" alt="JDLens 新版编辑工作台：左侧整理经历，右侧查看完整纸张预览，示例资料为虚构人物。" width="1920" height="1080" fetchpriority="high"><figcaption>一边整理内容，一边看见成稿。新版编辑工作台为开发预览，尚未包含在公开 alpha.2 安装包中。</figcaption></figure></section><section class="section shell"><div class="section-heading"><div><p class="eyebrow">START WHERE YOU ARE</p><h2>从你现在这一步开始。</h2></div><p>不必先弄懂所有功能。<br>选一条适合自己的起步路径。</p></div><div class="start-grid">${startTiles.map(([slug,title,text],i)=>`<a class="start-tile" href="/guide/${slug}/"><span class="number">0${i+1}</span><h3>${title}</h3><p>${text}</p><span aria-hidden="true">↗</span></a>`).join('')}</div></section><section class="workflow section"><div class="shell"><div class="section-heading"><div><p class="eyebrow">ONE CONTINUOUS WORKFLOW</p><h2>让求职过程，连起来。</h2></div><a class="quiet-link" href="/guide/">查看完整操作指南 →</a></div><ol class="workflow-list">${[['01','整理母版','把完整经历保存为事实底稿。','create-master'],['02','制作简历','按目标组织内容，预览并导出PDF。','assemble'],['03','理解岗位','保存职位，审阅匹配与改写建议。','matching'],['04','跟进投递','记录进展，准备面试并复盘回答。','applications']].map(([n,t,d,s])=>`<li><a href="/guide/${s}/"><span>${n}</span><h3>${t}</h3><p>${d}</p></a></li>`).join('')}</ol></div></section><section id="home-application-demo" class="section shell">
  <div class="featured-demo">
    <div>
      <h2>试着跟进一轮投递</h2>
      <p>用同一份虚构台账体验表格、看板、日历和统计。改动一条记录的状态，再看漏斗和趋势的变化。</p>
      <a href="${DEMO_PATH}" class="button">打开投递演示</a>
    </div>
    <figure>
      <img src="/assets/guide/55-application-stats.png" alt="JDLens 桌面版投递统计界面，显示投递漏斗、周趋势和渠道转化。" width="1440" height="1000" loading="lazy" decoding="async">
      <figcaption>JDLens 桌面版统计界面，使用虚构数据。</figcaption>
    </figure>
  </div>
</section><section class="section shell"><div class="section-heading"><div><p class="eyebrow">THE FIELD GUIDE</p><h2>每一个操作，都讲清楚。</h2></div><p>操作位置、填写方法、预期结果，<br>配合实际界面截图阅读。</p></div><div class="guide-grid">${['ai-setup','import-pdf','import-markdown','editor','backup','interview'].map((s,i)=>guideCard(find(s),i)).join('')}</div></section><section class="closing shell"><span class="eyebrow">YOUR EXPERIENCE. YOUR DESK.</span><h2>资料留在自己的设备，<br>节奏掌握在自己手里。</h2><p>母版、投递与备份采用本地资料库。AI是可选助手；主动调用时，相关内容会发送给你配置的模型服务。</p><div><a class="button" href="/downloads/">获取 JDLens ${arrow}</a><a class="quiet-link" href="/privacy/">了解资料如何保存 →</a></div></section></main>`,{active:'/'});

await emit('/guide/','使用指南','从快速入门到逐步操作，浏览 JDLens 的完整图文教程。',`<main id="main" class="shell section guide-hub"><p class="eyebrow">JDLENS FIELD GUIDE</p><h1>一步一步，把事情做好。</h1><p class="lead">先建立母版，再制作简历。<br>遇到问题，也有继续向前的方法。</p><a class="quickstart-banner" href="/guide/quickstart/"><div><span class="eyebrow">第一次使用？</span><h2>先走通一份简历。</h2><p>安装 → 建立母版 → 校对 → 导出PDF</p></div><span aria-hidden="true">→</span></a><div class="notice"><strong>先确认你的版本</strong><p>当前公开安装包为 alpha.2。“开发预览”标记的 Markdown 导入、新版编辑工作台等内容尚未正式发布。教程截图采用独立演示资料；AI页面使用预设响应，仅展示操作方式。</p></div><div class="section-heading"><h2>完整操作目录</h2><button class="text-button" data-search-open>搜索具体问题 <kbd>Ctrl K</kbd></button></div><div class="guide-grid">${chapters.map(guideCard).join('')}</div><div class="hub-bottom"><h2>准备一份练习材料</h2><p>不想直接使用自己的简历？可以先用虚构示例熟悉流程。</p><a class="quiet-link" href="/downloads/sample-export.pdf" download>下载 PDF 练习文件 ↓</a><a class="quiet-link" href="/downloads/sample.md" download>下载 Markdown 练习文件（开发预览）↓</a></div></main>`,{active:'/guide/'});

function sidebar(slug){return `<aside class="docs-sidebar"><details class="chapter-menu" open><summary>使用指南目录</summary><nav aria-label="教程章节"><a class="sidebar-start" href="/guide/quickstart/" ${slug==='quickstart'?'aria-current="page"':''}>快速入门</a>${chapters.map(c=>`<a href="/guide/${c.slug}/" ${slug===c.slug?'aria-current="page"':''}>${esc(c.title)}${c.preview?'<span class="nav-preview">预览</span>':''}</a>`).join('')}</nav></details><a class="sidebar-download" href="/downloads/">下载与版本说明 ↗</a></aside>`;}
function docsShell(slug,content,toc=[]){return `<main id="main" class="docs-shell">${sidebar(slug)}<article class="doc-article">${content}</article><aside class="on-this-page"><p class="eyebrow">本页内容</p><nav aria-label="本页步骤">${toc.map(([id,t])=>`<a href="#${esc(id)}">${esc(t)}</a>`).join('')}</nav><a href="#main" class="back-top">回到顶部 ↑</a></aside></main>`;}
const demonstration = {reference: REFERENCE, records: createDemoSeed()};
await emit(DEMO_PATH, '投递追踪与统计演示',
  '用虚构数据体验投递追踪、日历、看板和统计。筛选与状态改动只作用于本页演示。',
  renderDemoPage(demonstration), {active: DEMO_PATH, demo: true});

const search = [{
  title: '投递追踪与统计演示', chapter: '互动演示', preview: false, url: DEMO_PATH,
  text: '用虚构岗位练习筛选，切换投递表格、看板、日历和统计，查看漏斗、趋势和渠道转化。',
}];
for(const [index,c] of chapters.entries()){
 const intro=`<nav class="breadcrumbs" aria-label="面包屑"><a href="/guide/">使用指南</a><span>/</span><span>${esc(c.title)}</span></nav><header class="article-header">${badge(c.preview)}<h1>${esc(c.title)}</h1><p class="lead">${esc(c.description)}</p><div class="article-meta">${c.steps.length} 个步骤 <span>·</span> ${c.slug==='editor'?'截图 2026.10.26':'截图 2026.10.24'} <span>·</span> 虚构演示资料</div></header>${c.preview?'<div class="notice"><strong>本章适用于开发预览</strong><p>当前公开 alpha.2 安装包尚未包含本章功能。请在获得对应开发预览后操作，正式版本用户可先阅读其他章节。</p></div>':''}<p class="screenshot-note">截图来自开发预览演示环境，与你的正式版界面可能略有不同。AI结果为本地预设示例，真实结果以你的服务返回为准。点击截图可放大查看。</p>`;
 const demoLink = c.slug === 'applications' ? `<div class="notice"><strong>用示例先练习</strong>
   <p>切换四种视图，或改动一条投递状态，观察统计如何变化。</p>
   <a class="quiet-link" href="${DEMO_PATH}">打开投递演示</a></div>` : '';
 const steps=c.steps.map((s,i)=>{search.push({title:s.title,chapter:c.title,preview:c.preview,url:`/guide/${c.slug}/#${s.id}`,text:s.paragraphs.join(' ')});return `<section id="${s.id}" class="guide-step"><h2><span class="step-number">${String(i+1).padStart(2,'0')}</span>${esc(s.title)}</h2>${s.paragraphs.map((p,j)=>`<p class="${j===0?'step-action':p.startsWith('完成后：')?'step-result':'step-note'}">${inline(p)}</p>`).join('')}<figure class="step-figure"><button class="screenshot-button" data-image="${s.image}" data-caption="${esc(s.title)}" aria-label="放大截图：${esc(s.title)}"><img src="${s.image}" alt="${esc(s.title)}的 JDLens 界面截图" loading="lazy" decoding="async"><span class="zoom-label">放大查看 ↗</span></button><figcaption>${esc(s.title)} · ${c.slug==='editor'?'开发预览，合成验收示例':'虚构演示，界面以实际版本为准'}</figcaption></figure></section>`;}).join('');
 const next=chapters[index+1],prev=chapters[index-1];
 const pagination=`<nav class="chapter-pagination" aria-label="章节翻页">${prev?`<a href="/guide/${prev.slug}/"><span>上一章</span><strong>← ${esc(prev.title)}</strong></a>`:'<span></span>'}${next?`<a href="/guide/${next.slug}/"><span>下一章</span><strong>${esc(next.title)} →</strong></a>`:`<a href="/guide/"><span>全部章节</span><strong>返回使用指南 →</strong></a>`}</nav>`;
 await emit(`/guide/${c.slug}/`,c.title,c.description,docsShell(c.slug,intro+demoLink+steps+pagination,c.steps.map(s=>[s.id,s.title])),{active:'/guide/',article:true});
 search.push({title:c.title,chapter:'章节',preview:c.preview,url:`/guide/${c.slug}/`,text:c.description});
}

const quickSteps=[['install','安装并打开 JDLens','从下载页获取 Windows 11 x64 预览安装包。安装完成后启动，先确认左侧能看到“简历”“JD”“匹配”“投递”“面试”。','/downloads/','下载与安装','00-workbench.png'],['master','先建立一份母版','进入“简历”，选择“导入文件”读取现有PDF／DOCX；没有文件时，点“新建母版”逐步填写。母版用于保存完整真实经历。','/guide/import-pdf/','从现有简历开始','01-library.png'],['review','认真校对识别结果','使用AI前先配置并测试自己的模型服务。识别后逐项核对姓名、时间、单位、职责和数字；不确定的信息保留待补充，确认后再建档。','/guide/ai-setup/','配置可选AI','19-review-top.png'],['pdf','预览并导出一份PDF','从母版制作独立简历，组织适合目标岗位的内容。检查纸张和分页，导出后用PDF阅读器核对显示效果。','/guide/export/','预览与导出PDF','01-library.png'],['backup','做一次备份，再继续探索','进入“本地数据与备份”，导出备份ZIP并保存到安全位置。之后可以保存职位、审阅匹配结果和记录投递。','/guide/backup/','备份与恢复','70-backup-entry.png']];
// Use an existing reviewed image for each quick-start illustration.
const availableImages=new Set(await readdir(join(out,'assets/guide')));
quickSteps[2][5]=find('import-markdown').steps[3].image.split('/').at(-1);
quickSteps[3][5]=find('export').steps[0].image.split('/').at(-1);
for(const step of quickSteps)assert.ok(availableImages.has(step[5]),'Quick-start image must exist');
const quickContent=`<nav class="breadcrumbs"><a href="/guide/">使用指南</a><span>/</span>快速入门</nav><header class="article-header"><span class="badge">第一次使用</span><h1>先走通一份简历。</h1><p class="lead">从安装到导出，先完成最重要的五步。</p></header><div class="notice"><strong>准备好你的材料</strong><p>现有PDF／DOCX简历，或一份准备手工整理的真实经历。AI功能需要你自己的服务配置；手工建档和基础管理可以独立使用。</p></div>${quickSteps.map(([id,title,text,url,label,img],i)=>`<section class="guide-step" id="${id}"><h2><span class="step-number">0${i+1}</span>${title}</h2><p>${text}</p><a class="quiet-link" href="${url}">${label} →</a><figure class="step-figure"><button class="screenshot-button" data-image="/assets/guide/${availableImages.has(img)?img:'00-workbench.png'}" data-caption="${title}" aria-label="放大截图：${title}"><img src="/assets/guide/${availableImages.has(img)?img:'00-workbench.png'}" alt="${title}的虚构演示界面" loading="lazy"></button></figure></section>`).join('')}<div class="notice"><strong>遇到错误也可以继续</strong><p>导入失败时，先保留原文件与已解析内容，记录错误码，再查看恢复指南。不要因为AI结果不完整就直接覆盖已有母版。</p><a href="/guide/recovery/">查看超时、重试与人工填写 →</a></div>`;
await emit('/guide/quickstart/','快速入门','按五个步骤安装JDLens、建立母版、校对简历并导出PDF。',docsShell('quickstart',quickContent,quickSteps.map(s=>[s[0],s[1]])),{active:'/guide/',article:true});

await emit('/downloads/','下载 JDLens','下载JDLens Windows预览版、浏览器扩展与虚构练习文件，核对公开版本与功能范围。',`<main id="main" class="shell section download-page"><p class="eyebrow">GET JDLENS</p><h1>把工作台，放在自己桌面。</h1><p class="lead">当前公开版本：2.0.0-alpha.2<br>Windows 11 x64 · 未签名预览版 · 2026.10.22</p><section class="download-panel"><div><span class="badge">桌面应用</span><h2>JDLens for Windows</h2><p>简历母版、职位、匹配、投递与面试，集中在自己的设备。</p><a class="button" href="${setup}">下载 Windows 安装包 ↓</a><p class="download-size">EXE · 129.1 MB · alpha.2</p></div><div class="download-details"><h3>安装前先了解</h3><ul><li>当前是Windows 11 x64预览版，尚未提供macOS/Linux安装包。</li><li>安装包未使用Windows发布者证书签名，系统可能显示未知发布者提示。请核对下载来源和校验和。</li><li>alpha.2 的应用内更新清单已过期。升级请手动下载安装包，先导出备份并正常退出旧版。</li><li>Markdown导入、新版编辑器等标注“开发预览”的功能尚未包含在这个安装包中。</li></ul></div></section><details class="checksum"><summary>核对安装包 SHA-256</summary><code>${checksum}</code><p>文件名：JDLens-2.0.0-alpha.2-x64-Setup.exe</p><a href="${releaseBase}SHA256SUMS">查看官方校验文件 ↗</a></details><div class="resource-grid"><section><span class="eyebrow">BROWSER COMPANION</span><h2>Chrome / Edge 扩展</h2><p>包含扩展目录与离线入门指南。解压后按教程加载，再与桌面配对。</p><a class="quiet-link" href="${extension}">下载扩展与指南 ZIP ↓</a><a class="quiet-link" href="/guide/extension/">逐步安装说明 →</a></section><section><span class="eyebrow">PRACTICE FILES</span><h2>先用虚构资料练习</h2><p>练习文件没有真实个人资料。PDF可用于公开版；Markdown供支持该功能的开发预览使用。</p><a class="quiet-link" href="/downloads/sample-export.pdf" download>PDF 练习文件 ↓</a><a class="quiet-link" href="/downloads/sample.md" download>Markdown 练习文件 ↓</a></section></div></main>`,{active:'/downloads/'});

const faqs=[['母版和独立简历有什么区别？','母版保存完整事实。独立简历按岗位或用途组织内容，可在确认范围后单独编辑；不要把裁剪后的投递版本当成唯一经历底稿。'],['为什么下载alpha.2以后找不到Markdown入口？','Markdown导入和新版编辑工作台目前属于开发预览。公开alpha.2尚未包含；请以网站中的版本标记判断适用范围。'],['导入超时后，内容丢了吗？','失败提示会说明保留情况。保留原文件；已解析内容通常可以用于重试或人工归类。查看“超时、重试与人工填写”，先校对再确认创建。'],['什么是原文引用校验？','它检查AI给出的出处能否对应到导入原文。校验失败可能是AI引用位置或引用文字不准确，不等于你的经历有问题。可重试一次，或直接人工填写。'],['正常文档为什么会显示安全错误？','旧版本可能将普通PDF链接或WPS DOCX元数据误判为危险内容。相关误报已在开发预览修复，尚未更新公开alpha.2安装包。请保留原文件并反馈版本与错误码，或先用人工建档。'],['Key和简历会传给网站吗？','这个教程站不接收简历或Key。桌面AI任务由你主动发起，相关内容发送到你配置的模型服务；详细边界见隐私说明。']];
await emit('/updates/','版本与常见问题','区分JDLens公开版本与开发预览，查找导入、母版、AI及备份常见问题。',`<main id="main" class="shell section narrow-page"><p class="eyebrow">RELEASE NOTES</p><h1>知道你正在用哪一版。</h1><p class="lead">公开安装包与开发预览分开说明。<br>教程更新，不代表应用已经自动升级。</p><section class="release-item"><div class="release-date">2026.10.22</div><div><span class="badge">当前公开预览</span><h2>2.0.0-alpha.2</h2><p>加入浏览器扩展与桌面配对、职位预览后发送、桌面再次确认保存，以及离线入门指南。</p><a class="quiet-link" href="/downloads/">下载公开版本 →</a></div></section><section class="release-item"><div class="release-date">开发中</div><div><span class="badge preview">尚未公开发包</span><h2>下一版开发预览</h2><ul><li>Markdown整篇导入与直接完善母版。</li><li>简历编辑器可调分栏、模板试穿和折叠样式入口。</li><li>PDF链接与DOCX常见元数据误拦截修复。</li><li>导入文本合并、AI结构化提示与恢复体验改进。</li></ul><p>本网站包含这些功能的预览教程。正式分发以新的安装包和版本公告为准。</p></div></section><section class="faq"><div class="section-heading"><h2>常见问题</h2></div>${faqs.map(([q,a],i)=>`<details id="faq-${i+1}"><summary>${q}</summary><p>${a}</p></details>`).join('')}<p>仍有问题？反馈应用版本、操作步骤和错误码即可，请勿发送 API Key。<a href="/privacy/#feedback">选择反馈方式 →</a></p></section></main>`,{active:'/updates/'});

await emit('/privacy/','隐私与资料说明','了解JDLens桌面资料、本地备份、可选AI服务与教程站的访问边界。',`<main id="main" class="shell section narrow-page prose"><p class="eyebrow">YOUR DATA</p><h1>先说明，资料在哪里。</h1><p class="lead">你使用的是本地优先的求职工作台。<br>不同操作，会经过不同的数据路径。</p><h2>桌面资料与备份</h2><p>母版、JD、投递和面试等业务资料保存在当前设备的本地资料库。浏览器版与桌面版、正式版与独立本地测试版，可能使用不同资料目录，不会自动同步。</p><p>在“本地数据与备份”导出备份ZIP，用于资料恢复与迁移。备份不包含API Key；换电脑后需要重新配置模型服务。恢复前先检查文件和冲突计划，确认合并或替换范围。</p><h2>可选的AI服务</h2><p>主动运行AI结构化、匹配、改写或面试任务时，完成该任务所需的相关内容会发送到你选择的模型服务。费用由对应服务商按账号计费，服务商的数据政策也适用。请在调用前确认端点和模型配置。</p><p>Windows桌面版通过本机系统保护机制保存Key。不要把Key写进简历、反馈截图或公开文档，也不要将测试版的资料路径当作可以清理的缓存。</p><h2>本教程网站</h2><p>本网站提供公开介绍、教程和下载链接，不提供上传简历或输入API Key的功能。页面未加入广告或第三方统计脚本，搜索在浏览器中对公开教程内容进行。托管平台可能处理基础访问日志。</p><p>图文示例中的人物、岗位和练习文件为虚构资料。AI页面使用预设响应展示操作过程，不表示真实模型质量或固定耗时。原生系统窗口没有逐步实拍时，教程会以文字说明。</p><h2 id="feedback">反馈与安全报告</h2><p>普通问题请在 <a href="${issueUrl}">GitHub Issues</a> 反馈。安全漏洞请使用<a href="${privateReportUrl}">私密报告表单</a>，请勿在公开讨论区披露细节。</p><p>请只提供版本、错误码和脱敏复现步骤。请勿上传密钥、简历或完整备份。</p><a class="button" href="/guide/backup/">先做一份本地备份 →</a></main>`);
await emit('/404.html','没有找到这一页','返回JDLens使用指南，继续查找操作步骤。',`<main id="main" class="shell not-found"><p class="eyebrow">404 / PAGE NOT FOUND</p><h1>这一页，暂时翻不到。</h1><p>链接可能已经变化。回到目录，或搜索你要完成的操作。</p><a class="button" href="/guide/">返回使用指南 →</a><button class="text-button" data-search-open>搜索教程</button></main>`);
await mkdir(join(out,'assets'),{recursive:true});
for (const asset of ['site.css', 'site.js', 'demo.css', 'demo.js', 'demo-model.mjs', 'demo-views.mjs']) {
  await cp(join(root, 'src', asset), join(out, 'assets', asset));
}
await writeFile(join(out, 'demo-data.json'), JSON.stringify(demonstration));
for(const [q,a] of faqs.entries())search.push({title:a[0],chapter:'常见问题',preview:false,url:`/updates/#faq-${q+1}`,text:a[1]});
await writeFile(join(out,'search-index.json'),JSON.stringify(search));
await writeFile(join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile(join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(p=>p.path!=='/404.html').map(p=>`<url><loc>${origin}${p.path}</loc></url>`).join('')}</urlset>`);
await writeFile(join(out,'build-manifest.json'),JSON.stringify({pages,chapters:chapters.length,steps:chapters.reduce((n,c)=>n+c.steps.length,0),publicVersion:'2.0.0-alpha.2'},null,2));
console.log(JSON.stringify({pages:pages.length,chapters:chapters.length,steps:chapters.reduce((n,c)=>n+c.steps.length,0),output:out}));
