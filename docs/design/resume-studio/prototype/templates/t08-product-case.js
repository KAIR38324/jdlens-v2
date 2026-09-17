/* 模板 08 · 产品案 —— 渲染定义（render-core.js 两栏契约） */
window.JD_TPL = {
  id: 'product-case',
  name: '产品案',
  scene: 'creative-product',
  columns: 2,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],
  twoColumn: true,

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;

    /* ——— 指标提取：从首条 bullet 取首个数字片段（4.2k / 60+ / 500+） ——— */
    function firstMetric(it) {
      if (!it.bullets || !it.bullets.length) return null;
      var m = String(it.bullets[0])
        .match(/\d+(?:,\d{3})*(?:\.\d+)?\s*(?:万|亿|k|K|w|W|M|G|%|\+|×|倍)?/);
      if (!m) return null;
      var raw = m[0].replace(/\s+/g, '');
      var p = raw.match(/^([\d.,]+)(.*)$/);
      return { num: p[1], unit: p[2] || '', match: m[0] };
    }
    function cardDesc(it, mt) {
      var t = String(it.bullets[0]).replace(mt.match, '');
      t = t.replace(/\s{2,}/g, ' ').replace(/^[，,、·\s:：]+/, '').trim();
      return t || it.subtitle || '';
    }

    /* ——— 页眉：姓名 / 头衔 + 联系信息 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li><span class="t8-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    var header = '<header class="t8-header r-keep">' +
      '<div class="t8-id">' +
      '<h1 class="t8-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t8-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t8-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 个人总结（main 首位，ctx.stdSection 骨架） ——— */
    function summarySec() {
      if (!d.basics.summary) return '';
      return ctx.stdSection('summary', L.summary,
        '<article class="r-item"><p class="t8-summary" style="margin:0">' +
        esc(d.basics.summary) + '</p></article>');
    }

    /* ——— 卡片带：代表产品（projects 前 2 项，指标大字 + 成果一行 + 关键词标签） ——— */
    function bandSec(items) {
      var cards = items.slice(0, 2).map(function (it, i) {
        var mt = firstMetric(it);
        var body =
          '<div class="t8-card-head"><h3>' + esc(it.title) + '</h3>' +
          '<span class="t8-card-idx">0' + (i + 1) + '</span></div>' +
          (it.subtitle ? '<div class="t8-card-sub">' + esc(it.subtitle) + '</div>' : '') +
          '<p class="t8-card-desc" style="margin:0">' + esc(mt ? cardDesc(it, mt) : (it.bullets[0] || it.subtitle)) + '</p>' +
          ctx.chips(it.keywords);
        if (mt) {
          return '<article class="r-item t8-card">' +
            '<div class="t8-metric"><span class="t8-metric-num">' + esc(mt.num) +
            '</span><span class="t8-metric-unit">' + esc(mt.unit) + '</span></div>' +
            '<div class="t8-card-body">' + body + '</div></article>';
        }
        return '<article class="r-item t8-card no-metric"><div class="t8-card-body">' + body + '</div></article>';
      }).join('');
      return ctx.stdSection('projects', L.projects, cards, 't8-band');
    }

    /* 卡片带之外的剩余项目（long 数据第 3 项起）在主栏以标准条目续列，不丢字段 */
    function restProjectItem(it) {
      return '<article class="r-item">' +
        '<div class="t8-item-head"><span class="t8-item-titles"><h3>' + esc(it.title) +
        '</h3><span class="t8-org">' + esc(it.subtitle) + '</span></span>' +
        '<span class="t8-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
        ctx.bullets(it) + ctx.chips(it.keywords) + '</article>';
    }

    /* ——— 条目渲染 ——— */
    function workItem(it) {
      return '<article class="r-item">' +
        '<div class="t8-when">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</div>' +
        '<div class="t8-item-head"><span class="t8-item-titles"><h3>' + esc(it.title) +
        '</h3><span class="t8-org">' + esc(it.subtitle) + '</span></span></div>' +
        ctx.bullets(it) + ctx.chips(it.keywords) + '</article>';
    }
    function stdItem(it) {
      return '<article class="r-item">' +
        '<div class="t8-item-head"><span class="t8-item-titles"><h3>' + esc(it.title) +
        '</h3><span class="t8-org">' + esc(it.subtitle) + '</span></span>' +
        '<span class="t8-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
        ctx.bullets(it) + ctx.chips(it.keywords) + '</article>';
    }
    function lineItem(it) {
      return '<article class="r-item">' +
        '<div class="t8-line"><span class="t8-line-main"><strong>' + esc(it.title) +
        '</strong><span>' + esc(it.subtitle) + '</span></span>' +
        '<span class="t8-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
        ctx.bullets(it) + '</article>';
    }
    function skillItem(it) {
      return '<article class="r-item"><h3 class="t8-skill-name">' + esc(it.title) + '</h3>' +
        ctx.chips(it.keywords) + '</article>';
    }
    function langItem(it) {
      return '<article class="r-item t8-lang"><strong>' + esc(it.title) +
        '</strong><span>' + esc(it.subtitle) + '</span></article>';
    }
    function miniItem(it) {
      return '<article class="r-item">' +
        '<div class="t8-line"><span class="t8-line-main"><strong>' + esc(it.title) +
        '</strong></span><span class="t8-mini-date">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
        (it.subtitle ? '<div class="t8-mini-sub">' + esc(it.subtitle) + '</div>' : '') + '</article>';
    }

    function itemHtml(sec, it) {
      if (sec.key === 'skills') return skillItem(it);
      if (sec.key === 'languages') return langItem(it);
      if (sec.key === 'certifications' || sec.key === 'awards') return miniItem(it);
      if (sec.key === 'work') return workItem(it);
      if (sec.key === 'education') return lineItem(it);
      return stdItem(it);
    }

    /* ——— 分栏：rail = 技能/证书/奖项/语言；main = 总结/经历/项目/教育/自定义 ——— */
    var railKeys = { skills: 1, certifications: 1, awards: 1, languages: 1 };
    var secs = ctx.sections();
    var band = '', rail = '', main = summarySec();

    secs.forEach(function (sec) {
      if (sec.key === 'projects') {
        if (!band) {
          band = bandSec(sec.items);
          /* 第 3 项起进入主栏「其余项目」小节，保证长内容不丢字段 */
          var rest = sec.items.slice(2);
          if (rest.length) {
            main += ctx.stdSection('projects-more', L.projects,
              rest.map(restProjectItem).join(''), 't8-rest');
          }
        }
        return; /* 项目主节已由卡片带承载，不重复渲染 */
      }
      var items = sec.items.map(function (it) { return itemHtml(sec, it); }).join('');
      var block = ctx.stdSection(sec.key, sec.title, items,
        railKeys[sec.key] ? 't8-inrail' : (sec.key === 'work' ? 't8-tl' : ''));
      if (railKeys[sec.key]) rail += block; else main += block;
    });

    /* 卡片带视觉上突出，但 DOM 顺序固定在页眉之后、经历之前（headerBlocks 内） */
    return {
      header: header + band,
      rail: rail,
      main: main
    };
  }
};
