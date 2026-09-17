/* ==========================================================================
   JDLens V2 · Resume Studio 原型渲染核心（render-core.js）
   - 模板契约：window.JD_TPL = { id, name, render(ctx) -> htmlString }
   - ctx 提供 esc / dateRange / bullets / chips / details / contact / sections
   - 分页：纸张高度固定（297mm / 279.4mm），内容按 .r-section > (.r-sec-head + .r-items > .r-item)
     粒度跨页搬运；条目 break-inside avoid；栏目标题不孤立于页尾
   - URL 参数：?data=standard|short|long|english|mixed|stress|empty
                &density=relaxed|standard|compact &paper=a4|letter
                &gray=1 &embed=1
   ========================================================================== */

(function () {
  'use strict';

  var JD = window.JD = {};

  /* ——— URL 参数 ——— */
  JD.params = function () {
    var q = new URLSearchParams(location.search);
    return {
      data: q.get('data') || 'standard',
      density: q.get('density') || 'standard',
      paper: (q.get('paper') || 'a4').toLowerCase(),
      gray: q.get('gray') === '1',
      embed: q.get('embed') === '1'
    };
  };

  /* 数字片段加粗（业绩/指标可读性；先转义再替换，标签安全） */
  JD.nb = function (s) {
    return JD.esc(s).replace(
      /(\d[\d.,]*\s*(?:%|ms|s|万|k|K|\+|倍|人|条|页|项|年|FPS|PV|stars)?)/g,
      '<strong class="r-nb">$1</strong>'
    );
  };

  /* 首个数字片段提取（KPI / metric 大字） */
  JD.metric = function (s) {
    var m = String(s || '').match(/\d[\d.,]*\s*(?:%|ms|s|万|k|K|\+|倍|人|条|页|项|年|FPS|PV|stars)?/);
    return m ? m[0].trim() : '';
  };

  /* ——— HTML 转义（原型同样遵守 NFR-06：不注入未转义内容） ——— */
  JD.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  function fmtDate(date, L, lang) {
    if (!date || !date.year) return '';
    if (lang === 'en-US') {
      var m = date.month ? L.months[date.month - 1] + ' ' : '';
      return m + date.year;
    }
    return date.year + (date.month ? '.' + L.months[date.month - 1] : '');
  }

  JD.dateRange = function (it, L, lang) {
    var s = fmtDate(it.startDate, L, lang);
    var e = it.current ? L.present : fmtDate(it.endDate, L, lang);
    if (!s && !e) return '';
    if (s && e) return s + ' ' + L.dateJoin + ' ' + e;
    return s || e;
  };

  /* ——— 常用内容原语（返回 HTML 字符串，模板自由组合） ——— */
  JD.bullets = function (it, cls) {
    if (!it.bullets || !it.bullets.length) return '';
    var lis = it.bullets.map(function (b) { return '<li>' + JD.esc(b) + '</li>'; }).join('');
    return '<ul class="r-bullets' + (cls ? ' ' + cls : '') + '">' + lis + '</ul>';
  };

  JD.chips = function (arr, cls) {
    if (!arr || !arr.length) return '';
    return '<span class="r-chips' + (cls ? ' ' + cls : '') + '">' +
      arr.map(function (k) { return '<span class="r-chip">' + JD.esc(k) + '</span>'; }).join('') +
      '</span>';
  };

  JD.details = function (it) {
    if (!it.details) return '';
    var rows = Object.keys(it.details).map(function (k) {
      var v = it.details[k];
      if (v == null) return '';
      return '<div class="r-detail"><dt>' + JD.esc(k) + '</dt><dd>' + JD.esc(String(v)) + '</dd></div>';
    }).join('');
    return rows ? '<dl class="r-details">' + rows + '</dl>' : '';
  };

  /* 联系信息归一化（空字段跳过） */
  JD.contact = function (basics) {
    var rows = [];
    if (basics.email) rows.push({ label: '邮箱', value: basics.email, href: 'mailto:' + basics.email });
    if (basics.phone) rows.push({ label: '电话', value: basics.phone, href: 'tel:' + basics.phone.replace(/\s/g, '') });
    if (basics.location) rows.push({ label: '城市', value: basics.location });
    (basics.links || []).forEach(function (l) {
      rows.push({ label: l.label, value: l.url.replace(/^https?:\/\//, ''), href: l.url, external: true });
    });
    return rows;
  };

  /* ——— 章节清单（含 customSections；隐藏章节由 ?hide= 模拟） ——— */
  JD.sections = function (data, L) {
    var list = [];
    function push(key, title, items) {
      if (!items || !items.length) return;
      list.push({ key: key, title: title, items: items });
    }
    push('work', L.work, data.work);
    push('projects', L.projects, data.projects);
    push('education', L.education, data.education);
    push('skills', L.skills, data.skills);
    push('certifications', L.certifications, data.certifications);
    push('awards', L.awards, data.awards);
    push('languages', L.languages, data.languages);
    (data.customSections || []).forEach(function (cs) {
      push(cs.sectionId, cs.title, cs.items);
    });
    var hide = (new URLSearchParams(location.search)).get('hide');
    if (hide) {
      var keys = hide.split(',');
      list = list.filter(function (s) { return keys.indexOf(s.key) < 0; });
    }
    return list;
  };

  /* 标准章节骨架：分页器按 .r-sec-head / .r-item 粒度拆分 */
  JD.stdSection = function (key, title, itemsHtml, extraCls) {
    return '<section class="r-section' + (extraCls ? ' ' + extraCls : '') + '" data-sec="' + JD.esc(key) + '">' +
      '<div class="r-sec-head"><h2>' + JD.esc(title) + '</h2></div>' +
      '<div class="r-items">' + itemsHtml + '</div></section>';
  };

  /* ——— 分页器 ——— */
  function overflow(sheet) {
    return sheet.scrollHeight > sheet.clientHeight + 2 || sheet.scrollWidth > sheet.clientWidth + 2;
  }

  function makeSheet() {
    var sheet = document.createElement('div');
    sheet.className = 'r-sheet';
    sheet.innerHTML = '<div class="r-sheet-inner"></div>';
    return sheet;
  }

  function isDepleted(block) {
    var items = block.querySelector(':scope > .r-items');
    return !!items && items.children.length === 0 && !!block.querySelector(':scope > .r-sec-head');
  }

  /* 尝试整块放置 */
  function tryWhole(sheet, block) {
    var inner = sheet.firstElementChild;
    inner.appendChild(block);
    if (overflow(sheet)) { inner.removeChild(block); return false; }
    return true;
  }

  /* 尝试拆分放置：栏目标题 + 尽量多的条目；返回剩余（原 block 已被削减） */
  function trySplit(sheet, block) {
    var inner = sheet.firstElementChild;
    var itemsEl = block.querySelector(':scope > .r-items');
    var headEl = block.querySelector(':scope > .r-sec-head');
    if (!itemsEl || !headEl || !itemsEl.children.length) return null;

    var headClone = headEl.cloneNode(true);
    headClone.classList.add('r-sec-cont');
    inner.appendChild(headClone);
    var placed = 0;
    while (itemsEl.children.length) {
      var it = itemsEl.firstElementChild;
      inner.appendChild(it);
      if (overflow(sheet)) { inner.removeChild(it); itemsEl.prepend(it); break; }
      placed++;
    }
    if (placed === 0) { inner.removeChild(headClone); return null; }
    return block; // 剩余条目仍在 block 中
  }

  function paginate(root, blocks) {
    var queue = blocks.slice();
    var guard = 0;
    while (queue.length && guard++ < 60) {
      var sheet = makeSheet();
      root.appendChild(sheet);
      var placedAny = false;
      while (queue.length) {
        var block = queue[0];
        if (isDepleted(block)) { queue.shift(); continue; }
        if (tryWhole(sheet, block)) { queue.shift(); placedAny = true; continue; }
        var rest = trySplit(sheet, block);
        if (rest) { placedAny = true; continue; } // rest 即 queue[0]，继续尝试本页后续块
        if (!placedAny) { sheet.firstElementChild.appendChild(block); queue.shift(); }
        break;
      }
    }
  }

  /* 通用列填充：rail/main 两栏模板复用同一套放置/拆分逻辑 */
  function fillColumn(container, queue) {
    var placedAny = false;
    var guard = 0;
    while (queue.length && guard++ < 80) {
      var block = queue[0];
      if (isDepleted(block)) { queue.shift(); continue; }
      if (tryWholeIn(container, block)) { queue.shift(); placedAny = true; continue; }
      var rest = trySplitIn(container, block);
      if (rest) { placedAny = true; continue; }
      break;
    }
    return placedAny;
  }

  function overflowEl(el) {
    return el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
  }
  function tryWholeIn(container, block) {
    container.appendChild(block);
    if (overflowEl(container)) { container.removeChild(block); return false; }
    return true;
  }
  function trySplitIn(container, block) {
    var itemsEl = block.querySelector(':scope > .r-items');
    var headEl = block.querySelector(':scope > .r-sec-head');
    if (!itemsEl || !headEl || !itemsEl.children.length) return null;
    var headClone = headEl.cloneNode(true);
    headClone.classList.add('r-sec-cont');
    container.appendChild(headClone);
    var placed = 0;
    while (itemsEl.children.length) {
      var it = itemsEl.firstElementChild;
      container.appendChild(it);
      if (overflowEl(container)) { container.removeChild(it); itemsEl.prepend(it); break; }
      placed++;
    }
    if (placed === 0) { container.removeChild(headClone); return null; }
    return block;
  }

  /* 两栏分页：页眉仅首页；rail/main 各自按页填充，跨页自然延续 */
  function paginateTwoCol(root, headerBlocks, railBlocks, mainBlocks) {
    var rail = railBlocks.slice(), main = mainBlocks.slice();
    var header = headerBlocks.slice();
    var guard = 0;
    while ((rail.length || main.length || header.length) && guard++ < 60) {
      var sheet = makeSheet();
      root.appendChild(sheet);
      var inner = sheet.firstElementChild;
      while (header.length) { inner.appendChild(header.shift()); } /* 页眉全部块仅首页 */
      var grid = document.createElement('div');
      grid.className = 'r-2col';
      var railEl = document.createElement('div');
      railEl.className = 'r-rail';
      var mainEl = document.createElement('div');
      mainEl.className = 'r-main';
      grid.appendChild(railEl); grid.appendChild(mainEl);
      inner.appendChild(grid);
      fillColumn(railEl, rail);
      fillColumn(mainEl, main);
      if (!railEl.children.length && !mainEl.children.length && header.length === 0) {
        root.removeChild(sheet);
        break;
      }
    }
  }

  /* ——— 模板挂载入口 ——— */
  JD.mount = function (root, tpl) {
    var p = JD.params();
    var data = window.JD_DATASETS[p.data] || window.JD_DATASETS.standard;
    var lang = data.meta.lang;
    var L = window.JD_LABELS[lang] || window.JD_LABELS['zh-CN'];

    root.classList.add('r-root');
    root.classList.add('r-density-' + (p.density === 'relaxed' || p.density === 'compact' ? p.density : 'standard'));
    if (p.paper === 'letter') root.classList.add('r-paper-letter');
    if (p.gray) root.classList.add('r-gray');
    if (p.embed) root.classList.add('r-embed');

    var ctx = {
      data: data, L: L, lang: lang, params: p,
      esc: JD.esc, dateRange: JD.dateRange, bullets: JD.bullets,
      chips: JD.chips, details: JD.details, contact: JD.contact,
      sections: function () { return JD.sections(data, L); },
      stdSection: JD.stdSection, nb: JD.nb, metric: JD.metric
    };

    var html = tpl.render(ctx);
    if (tpl.twoColumn) {
      var tmp2 = document.createElement('div');
      tmp2.innerHTML = html.header || '';
      var headerBlocks = Array.prototype.slice.call(tmp2.children);
      var rail = document.createElement('div');
      rail.innerHTML = html.rail || '';
      var main = document.createElement('div');
      main.innerHTML = html.main || '';
      paginateTwoCol(root, headerBlocks,
        Array.prototype.slice.call(rail.children),
        Array.prototype.slice.call(main.children));
    } else {
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var blocks = Array.prototype.slice.call(tmp.children);
      paginate(root, blocks);
    }

    document.title = tpl.name + ' · ' + data.meta.label + ' · JDLens 原型';
    if (typeof tpl.afterMount === 'function') tpl.afterMount(root, ctx);
  };

  window.JD_mountTemplate = function (tplName) {
    var root = document.getElementById('resume');
    if (!root) throw new Error('缺少 <main id="resume">');
    JD.mount(root, window.JD_TPL);
  };
})();
