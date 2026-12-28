/* JDLens V2 · 编辑器原型 chrome —— 按 window.JD_STATE 生成三栏工作台 DOM
 * 每个状态页只负责设置 JD_STATE；本文件保证各状态 chrome 完全一致。
 */
(function () {
  'use strict';
  var S = window.JD_STATE || {};
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* ——— 内联 SVG 图标 ——— */
  var I = {
    back: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg>',
    undo: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5 3 7l3.5 3.5"/><path d="M3 7h6a4 4 0 0 1 0 8h-1"/></svg>',
    redo: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3.5 13 7l-3.5 3.5"/><path d="M13 7H7a4 4 0 0 0 0 8h1"/></svg>',
    chevron: '<svg class="ed-card-chevron" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg>',
    eye: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M1.8 8s2.3-3.6 6.2-3.6S14.2 8 14.2 8 11.9 11.6 8 11.6 1.8 8 1.8 8Z"/><circle cx="8" cy="8" r="1.8"/></svg>',
    eyeOff: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.3 3.3l9.4 9.4"/><path d="M6.6 6.7a1.8 1.8 0 0 0 2.5 2.5"/><path d="M4.9 4.9C2.6 6.3 1.8 8 1.8 8s2.3 3.6 6.2 3.6c1 0 1.9-.2 2.7-.5M7.2 4.5c.26-.03.53-.05.8-.05 3.9 0 6.2 3.6 6.2 3.6s-.6 1-1.8 2.1"/></svg>',
    more: '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><circle cx="3" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="13" cy="8" r="1.3"/></svg>',
    grip: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><circle cx="5.5" cy="3.5" r="1.1"/><circle cx="10.5" cy="3.5" r="1.1"/><circle cx="5.5" cy="8" r="1.1"/><circle cx="10.5" cy="8" r="1.1"/><circle cx="5.5" cy="12.5" r="1.1"/><circle cx="10.5" cy="12.5" r="1.1"/></svg>',
    plus: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>',
    warn: '<svg class="ed-issue-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2 14.5 13a1 1 0 0 1-.9 1.5H2.4A1 1 0 0 1 1.5 13L8 2.2Z"/><path d="M8 6.5v3.2"/><circle cx="8" cy="12" r=".2" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m2.8 8.4 3.4 3.4 7-7.6"/></svg>',
    info: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.4v3.4"/><circle cx="8" cy="4.8" r=".2" fill="currentColor"/></svg>',
    download: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7"/><path d="M2.8 12.2h10.4"/></svg>',
    panel: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="2" y="2.8" width="12" height="10.4" rx="1.6"/><path d="M6 3v9.8"/></svg>',
    spinner: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 2.6a5.4 5.4 0 1 1-5.4 5.4"/></svg>',
    alert: '<svg viewBox="0 0 16 16" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6.4"/><path d="M8 4.8v3.6"/><circle cx="8" cy="11.2" r=".3" fill="currentColor"/></svg>',
    laptop: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="3" width="11.6" height="8" rx="1"/><path d="M1 13.5h14"/></svg>'
  };

  var body = document.body;
  body.classList.add('ed');

  /* ================= 数据（与模板同一虚构人物，编辑态字段子集） ================= */
  var SECTIONS = [
    { key: 'basics', name: '基本信息', count: null },
    { key: 'summary', name: '个人总结', count: null },
    { key: 'work', name: '工作经历', count: 3 },
    { key: 'projects', name: '项目经历', count: 2 },
    { key: 'education', name: '教育经历', count: 2 },
    { key: 'skills', name: '专业技能', count: 3 },
    { key: 'certifications', name: '证书资质', count: 0 },
    { key: 'awards', name: '获奖荣誉', count: 2 },
    { key: 'languages', name: '语言', count: 2 }
  ];
  var ISSUES = [
    { id: 'long-link', type: 'long-link', title: '链接过长', desc: 'GitHub 链接超出版心，可能折行', sev: 'warning', target: '相关链接' },
    { id: 'split-item', type: 'split-item', title: '条目跨页', desc: '「前端工程师 · 云脉」条目跨第 1–2 页', sev: 'warning', target: '工作经历' },
    { id: 'overflow', type: 'overflow', title: '疑似溢出', desc: '第 2 页内容超出安全边距 2mm', sev: 'blocking', target: '第 2 页' }
  ];

  var hiddenKeys = S.hidden || [];
  var collapsedCards = S.collapsedCards || [];

  /* ================= 顶栏 ================= */
  function saveChip() {
    var mode = S.save || 'saved';
    if (mode === 'saving') return '<span class="ed-save is-saving">' + I.spinner + '保存中…</span>';
    if (mode === 'error') return '<span class="ed-save is-error">' + I.warn.replace('ed-issue-icon', '') + '保存失败 · <u style="cursor:pointer">重试</u></span>';
    return '<span class="ed-save is-ok">' + I.check + '已保存 14:32</span>';
  }
  var issueCount = S.issues === 'none' ? 0 : (S.issueList || ISSUES).length;
  var blockingCount = (S.issueList || ISSUES).filter(function (i) { return i.sev === 'blocking'; }).length;

  var topbar = document.createElement('header');
  topbar.className = 'ed-topbar';
  topbar.innerHTML =
    '<button class="ed-back" aria-label="返回">' + I.back + '</button>' +
    '<span class="ed-title">林知远 · 高级前端工程师<small>定向版本 · 美团平台技术部 JD</small></span>' +
    saveChip() +
    '<div class="ed-topbar-actions">' +
    '<button class="ed-btn ed-btn-icon" disabled aria-label="撤销（不可用）">' + I.undo + '</button>' +
    '<button class="ed-btn ed-btn-icon" aria-label="重做">' + I.redo + '</button>' +
    '<span class="ed-sep"></span>' +
    '<button class="ed-btn">' + I.panel + '模板：墨线 ATS</button>' +
    '<button class="ed-btn">纸张：A4</button>' +
    (issueCount
      ? '<button class="ed-check-chip' + (blockingCount ? ' is-blocking' : '') + '">' + I.warn + '<span>版式检查 · ' + issueCount + ' 项' + (blockingCount ? '（含阻断）' : '') + '</span></button>'
      : '<button class="ed-check-chip" style="background:var(--jd-success-soft);color:var(--jd-success)">' + I.check + '<span>版式检查通过</span></button>') +
    '<button class="ed-btn ed-btn-primary">' + I.download + '导出 PDF</button>' +
    '</div>';
  body.appendChild(topbar);

  /* ================= 平板/手机：模式标签 ================= */
  if (S.viewport === 'tablet' || S.viewport === 'mobile') {
    var tabs = document.createElement('div');
    tabs.className = 'ed-tabs';
    tabs.innerHTML =
      '<button class="ed-tab' + (S.mode !== 'preview' ? ' is-active' : '') + '">' + I.panel + '编辑</button>' +
      '<button class="ed-tab' + (S.mode === 'preview' ? ' is-active' : '') + '">纸张预览</button>';
    body.appendChild(tabs);
    body.classList.add(S.mode === 'preview' ? 'ed-mode-preview' : 'ed-mode-edit');
  }

  /* ================= 工作台 ================= */
  var ws = document.createElement('div');
  ws.className = 'ed-workspace' + (S.leftCollapsed ? ' is-left-collapsed' : '');

  /* ---------- 左栏：结构与校样台 ---------- */
  var nav = document.createElement('aside');
  nav.className = 'ed-nav' + (S.leftCollapsed ? ' is-collapsed' : '') + (S.drawer ? ' is-drawer' : '');
  if (!S.leftCollapsed) {
    var secRows = SECTIONS.map(function (sec, idx) {
      var isHidden = hiddenKeys.indexOf(sec.key) >= 0;
      var dropLine = (S.drag && S.drag.overIndex === idx) ? '<div class="ed-drop-line"></div>' : '';
      return dropLine +
        '<div class="ed-sec-item' + (S.activeSection === sec.key ? ' is-active' : '') + (isHidden ? ' is-hidden-sec' : '') + '" data-sec="' + sec.key + '">' +
        '<button class="ed-drag-handle" aria-label="' + sec.name + ' 拖拽排序，或按 Alt+方向键">' + I.grip + '</button>' +
        '<span class="ed-sec-name">' + sec.name + '</span>' +
        (sec.count != null ? '<span class="ed-sec-count">' + sec.count + '</span>' : '') +
        '<button class="ed-icon-btn' + (isHidden ? '' : ' is-on') + '" aria-label="' + (isHidden ? '恢复显示' : '在简历中隐藏') + '">' + (isHidden ? I.eyeOff : I.eye) + '</button>' +
        '</div>';
    }).join('');
    var reorderMenu = '';
    if (S.reorderMenu) {
      var mi = S.reorderMenu.index;
      reorderMenu = '<div class="ed-reorder-menu" style="position:fixed;left:252px;top:' + (150 + mi * 41) + 'px">' +
        '<button disabled>' + I.grip + '上移<kbd>Alt+↑</kbd></button>' +
        '<button class="is-focused">下移<kbd>Alt+↓</kbd></button>' +
        '<button>移至顶部<kbd>Alt+Home</kbd></button>' +
        '<button>移至底部<kbd>Alt+End</kbd></button>' +
        '<hr style="border:none;border-top:1px solid var(--jd-ink-100);margin:4px 0">' +
        '<button style="color:var(--jd-danger)">删除栏目…</button></div>';
    }
    var issues = (S.issueList || ISSUES);
    nav.innerHTML =
      '<div class="ed-nav-head">' + I.panel + '<span>结构与校样台</span>' +
      '<button class="ed-icon-btn ed-collapse-btn" aria-label="折叠结构台">' + I.chevron + '</button></div>' +
      '<div class="ed-nav-scroll">' +
      '<div class="ed-nav-profile"><div class="ed-avatar">林</div>' +
      '<div><div class="ed-nav-profile-name">林知远 · 定向版</div>' +
      '<div class="ed-nav-profile-meta">完整度 86% · 模板 墨线 ATS</div></div></div>' +
      secRows + reorderMenu +
      '</div>' +
      '<div class="ed-proof">' +
      '<div class="ed-proof-head">' + I.warn + '版式问题' +
      '<span class="ed-proof-badge' + (blockingCount ? ' is-blocking' : '') + '">' + issueCount + '</span></div>' +
      '<div class="ed-proof-list">' +
      issues.map(function (it) {
        return '<div class="ed-issue' + (S.issue === it.id ? ' is-active' : '') + (it.sev === 'blocking' ? ' is-blocking' : '') + '">' +
          I.warn + '<div class="ed-issue-body"><div class="ed-issue-title">' + esc(it.title) + '</div>' +
          '<div class="ed-issue-desc">' + esc(it.desc) + '</div></div></div>';
      }).join('') +
      '</div></div>';
  } else {
    nav.innerHTML = '<button class="ed-expand-btn" aria-label="展开结构台">' + I.panel + '</button>';
  }
  ws.appendChild(nav);
  if (S.drawer) {
    var mask = document.createElement('div');
    mask.className = 'ed-drawer-mask';
    body.appendChild(mask);
  }

  /* ---------- 中栏：内容编辑 ---------- */
  var editor = document.createElement('section');
  editor.className = 'ed-editor';

  var hiddenBar = '';
  if (hiddenKeys.length) {
    hiddenBar = '<div class="ed-hidden-bar">' + I.eye +
      '<span>「获奖荣誉」已在简历中隐藏（内容保留，可随时恢复）</span>' +
      '<button>恢复显示</button><button style="color:var(--jd-ink-500);font-weight:400">撤销</button></div>';
  }
  var desktopHint = (S.viewport === 'mobile' && S.mode !== 'preview')
    ? '<div class="ed-desktop-hint">' + I.laptop +
      '<span><strong>精细排版建议在桌面完成。</strong>手机端可正常编辑内容与保存，纸张细节预览请以桌面版为准。</span></div>'
    : '';

  function card(key, title, count, completeness, bodyHtml, opts) {
    opts = opts || {};
    var isCollapsed = collapsedCards.indexOf(key) >= 0;
    var flash = (S.flashCard === key) ? ' is-flash' : '';
    return '<div class="ed-card' + (isCollapsed ? ' is-collapsed' : '') + flash + '" data-card="' + key + '">' +
      '<div class="ed-card-head">' +
      '<span class="ed-card-title">' + esc(title) +
      (count != null ? '<span class="ed-card-count">' + count + '</span>' : '') + '</span>' +
      (completeness ? '<span class="ed-complete ' + completeness.cls + '"><span class="ed-complete-dot"></span>' + completeness.label + '</span>' : '') +
      '<span class="ed-card-actions">' +
      (opts.hiddenInResume ? '<button class="ed-icon-btn" aria-label="已在简历中隐藏" style="color:var(--jd-accent)">' + I.eyeOff + '</button>' : '') +
      '<button class="ed-icon-btn" aria-label="在简历中隐藏">' + I.eye + '</button>' +
      '<button class="ed-icon-btn" aria-label="更多操作">' + I.more + '</button>' +
      I.chevron +
      '</span></div>' +
      '<div class="ed-card-body">' + bodyHtml + '</div></div>';
  }

  var fieldErr = S.issue === 'long-link'
    ? '<div class="ed-field-err">' + I.warn + '链接长度超过 80 字符，版式检查提示「long-link」</div>' : '';

  var basicsBody =
    '<div class="ed-field-row">' +
    '<div class="ed-field"><label>姓名<span class="ed-req">*</span></label><input class="ed-input" value="林知远"></div>' +
    '<div class="ed-field"><label>目标岗位</label><input class="ed-input" value="高级前端工程师 · 前端架构方向"></div>' +
    '</div>' +
    '<div class="ed-field-row">' +
    '<div class="ed-field"><label>邮箱</label><input class="ed-input" value="zhiyuan.lin@example.com"></div>' +
    '<div class="ed-field"><label>电话</label><input class="ed-input" value="+86 138 **** 0000"></div>' +
    '</div>' +
    '<div class="ed-field"><label>城市</label><input class="ed-input" value="上海 · 浦东"></div>' +
    '<div class="ed-field"><label>相关链接</label><input class="ed-input' + (S.issue === 'long-link' ? ' is-error' : '') + '" value="https://github.com/zhiyuanlin-dev/frontend-architecture-and-web-performance-notes">' + fieldErr + '</div>';

  var summaryBody =
    '<div class="ed-field"><label>个人总结<span class="ed-char-count">52 / 6000</span></label>' +
    '<textarea class="ed-textarea">9 年前端开发与架构经验，主导过 3 个从 0 到 1 的 Web 平台建设，专注高性能渲染、设计系统与工程效能。</textarea>' +
    '<div class="ed-field-hint"><span class="ed-ai-hint">' + I.info + 'AI 建议与原文分区展示，采纳前不会写入</span></div></div>';

  function entry(title, sub, open, extra) {
    return '<div class="ed-entry' + (open ? '' : ' is-collapsed') + '">' +
      '<div class="ed-entry-head"><span class="ed-entry-title">' + title + '</span>' +
      '<span class="ed-entry-sub">' + sub + '</span>' +
      '<span style="margin-left:auto;display:flex;gap:2px">' +
      '<button class="ed-icon-btn">' + I.eye + '</button><button class="ed-icon-btn">' + I.more + '</button>' + I.chevron + '</span></div>' +
      '<div class="ed-entry-body">' + (extra || '') + '</div></div>';
  }
  var workBody =
    entry('高级前端工程师', '杭州星衡网络科技有限公司 · 2021.04 – 至今', true,
      '<div class="ed-bullet-row"><textarea class="ed-textarea">主导电商中台前端架构升级，将首屏 LCP 从 4.2s 降至 1.8s，大促转化率提升 6.3%</textarea></div>' +
      '<div class="ed-bullet-row"><textarea class="ed-textarea">设计并落地跨 5 条业务线的设计系统「星衡 UI」，组件复用率达 78%</textarea></div>' +
      '<div class="ed-kw-input"><span class="ed-kw-tag">React</span><span class="ed-kw-tag">TypeScript</span><span class="ed-kw-tag">Next.js</span><input class="ed-input" style="width:90px;border-style:dashed" placeholder="+ 关键词"></div>') +
    entry('前端工程师', '上海云脉信息技术有限公司 · 2018.07 – 2021.03', false) +
    entry('前端开发工程师', '苏州启迪数字科技有限公司 · 2016.06 – 2018.06', false) +
    '<button class="ed-add-btn">' + I.plus + '添加一段经历</button>';

  var skillsBody =
    '<div class="ed-kw-input"><span class="ed-kw-tag" style="font-weight:600">前端工程</span><span class="ed-kw-tag">React</span><span class="ed-kw-tag">TypeScript</span><span class="ed-kw-tag">Next.js</span><span class="ed-kw-tag">Vue</span><span class="ed-kw-tag">Vite</span></div>' +
    '<div class="ed-kw-input"><span class="ed-kw-tag" style="font-weight:600">工程效能</span><span class="ed-kw-tag">CI/CD</span><span class="ed-kw-tag">性能监控</span><span class="ed-kw-tag">自动化测试</span></div>';

  editor.innerHTML = desktopHint + hiddenBar +
    card('basics', '基本信息', null, { cls: 'is-high', label: '完整' }, basicsBody) +
    card('summary', '个人总结', null, { cls: 'is-high', label: '完整' }, summaryBody) +
    card('work', '工作经历', 3, { cls: 'is-high', label: '完整' }, workBody) +
    card('projects', '项目经历', 2, { cls: 'is-mid', label: '2 项待补全' },
      entry('「研墨」开源富文本编辑器', '个人开源项目', false) +
      entry('星衡数据可视化平台', '公司核心项目', false) +
      '<button class="ed-add-btn">' + I.plus + '添加项目</button>') +
    card('skills', '专业技能', 3, { cls: 'is-mid', label: '1 组待完善' }, skillsBody,
      { hiddenInResume: hiddenKeys.indexOf('skills') >= 0 }) +
    card('awards', '获奖荣誉', 2, { cls: 'is-low', label: '已隐藏' }, '',
      { hiddenInResume: true });
  ws.appendChild(editor);

  /* ---------- 右栏：纸张预览 ---------- */
  var preview = document.createElement('section');
  preview.className = 'ed-preview';
  var pages = S.pages || 1;
  var stageHtml;
  if (S.preview === 'error') {
    stageHtml = '<div class="ed-preview-error">' + I.alert +
      '<h3>预览渲染失败</h3>' +
      '<p>纸张布局计算超时，你的编辑内容已安全保存在本地，未受影响。</p>' +
      '<p class="ed-req-id">requestId: pv_8f21c04e</p>' +
      '<div class="ed-preview-error-actions">' +
      '<button class="ed-btn ed-btn-primary">重试渲染</button>' +
      '<button class="ed-btn">使用简化预览</button></div></div>';
  } else {
    stageHtml = '<div class="ed-page-marker">第 ' + (S.page || 1) + ' 页 / 共 ' + pages + ' 页</div>';
    for (var pg = 1; pg <= pages; pg++) {
      var pins = '';
      if (S.pins) {
        S.pins.forEach(function (pin) {
          if (pin.page === pg) pins += '<div class="ed-pin' + (pin.blocking ? ' is-blocking' : '') + '" style="top:' + pin.top + '%"><span>' + pin.n + '</span></div>';
        });
      }
      stageHtml += '<div class="ed-sheet-frame">' +
        '<span class="ed-frame-badge">A4 · 第 ' + pg + ' 页</span>' + pins +
        '<iframe src="../templates/' + (S.template || 't01-inkline-ats') + '.html?embed=1&data=' + (S.data || 'standard') + '&density=' + (S.density || 'standard') + '" title="简历预览第 ' + pg + ' 页"></iframe></div>';
    }
  }
  preview.innerHTML =
    '<div class="ed-preview-bar">' +
    '<button class="ed-btn ed-btn-icon" aria-label="缩小">−</button>' +
    '<span class="ed-zoom-value">' + (S.zoom || 82) + '%</span>' +
    '<button class="ed-btn ed-btn-icon" aria-label="放大">＋</button>' +
    '<span class="ed-sep"></span>' +
    '<button class="ed-btn' + (S.fit === 'area' ? ' ed-btn-primary' : '') + '">适应区域</button>' +
    '<button class="ed-btn' + (S.fit === 'width' || !S.fit ? ' ed-btn-primary' : '') + '">适宽</button>' +
    '<button class="ed-btn">实际大小</button>' +
    '<span class="ed-sep"></span>' +
    '<span class="ed-page-nav"><button class="ed-btn ed-btn-icon" aria-label="上一页">‹</button>' +
    '<input value="' + (S.page || 1) + '" aria-label="页码"> / ' + pages +
    '<button class="ed-btn ed-btn-icon" aria-label="下一页">›</button></span>' +
    (S.overflow === false
      ? '<span class="ed-overflow-chip is-off">' + I.check + '无溢出</span>'
      : '<span class="ed-overflow-chip">' + I.warn + '第 2 页疑似溢出</span>') +
    '</div>' +
    '<div class="ed-preview-stage">' + stageHtml + '</div>';
  ws.appendChild(preview);
  body.appendChild(ws);

  if (S.toast) {
    var toast = document.createElement('div');
    toast.className = 'ed-toast';
    toast.innerHTML = I.check + esc(S.toast);
    body.appendChild(toast);
  }

  /* 拖拽幽灵（fixed 定位，避免被栏内滚动区裁剪） */
  if (S.drag) {
    var g = document.createElement('div');
    g.className = 'ed-drag-ghost';
    g.style.position = 'fixed';
    g.style.left = '46px';
    g.style.top = (118 + S.drag.index * 41) + 'px';
    g.innerHTML = I.grip + '<strong>' + esc(SECTIONS[S.drag.index].name) + '</strong><span style="color:var(--jd-ink-400);font-size:11px">放置到高亮位置</span>';
    body.appendChild(g);
  }

  /* 预览缩放：按舞台宽度等比 */
  function fitSheets() {
    if (S.preview === 'error') return;
    var stage = preview.querySelector('.ed-preview-stage');
    if (!stage) return;
    document.querySelectorAll('.ed-sheet-frame').forEach(function (frame) {
      var iframe = frame.querySelector('iframe');
      var avail = stage.clientWidth - 48;
      var natural = 794;
      var scale = Math.min((S.viewport === 'mobile' ? 0.42 : (avail / natural) * 0.92), S.fit === 'actual' ? 1 : 0.9);
      iframe.style.transform = 'scale(' + scale.toFixed(3) + ')';
      frame.style.width = (natural * scale) + 'px';
      frame.style.height = (1123 * scale) + 'px';
    });
  }
  window.addEventListener('load', fitSheets);
  fitSheets();
})();
