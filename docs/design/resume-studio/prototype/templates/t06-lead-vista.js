/* 模板 06 · 领御 —— 渲染定义（render-core.js 契约）
   咨询场景：页眉下「领导力速览」统计带（数字全部由数据实时计算）
   + 工作经历 bullets 数字片段自动加粗 + 条目标题层级加大 */
window.JD_TPL = {
  id: 'lead-vista',
  name: '领御',
  scene: 'consulting',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var html = '';

    /* 统计带自有文案：ctx.L 未覆盖的模板 chrome 按数据语言切换（英文数据不出现中文标签） */
    var SL = ctx.lang === 'en-US'
      ? { band: 'Leadership Snapshot', years: 'Years of Experience' }
      : { band: '领导力速览', years: '从业年限' };

    /* ——— 数字片段自动加粗：数字 + %/倍/万/亿/k/w 及常见中文量词单位 ——— */
    var NUM_RE = /(\d[\d,]*(?:\.\d+)?\s*(?:%|％|倍|万|亿|k\+?|K\+?|w\+?|W\+?|\+|个|条|项|次|家|人|页|款|套|年|月|天))/g;
    function bullets(it) {
      if (!it.bullets || !it.bullets.length) return '';
      var lis = it.bullets.map(function (b) {
        return '<li>' + esc(b).replace(NUM_RE, '<strong class="t6-num">$1</strong>') + '</li>';
      }).join('');
      return '<ul class="r-bullets">' + lis + '</ul>';
    }

    /* ——— 统计带数字（实时计算）：最早 startDate 至今年数 / work / projects / languages 长度 ——— */
    var now = new Date();
    var earliest = null;
    (d.work || []).forEach(function (w) {
      var s = w.startDate;
      if (!s || !s.year) return;
      if (!earliest || s.year < earliest.year ||
          (s.year === earliest.year && (s.month || 0) < (earliest.month || 0))) earliest = s;
    });
    var years = 0;
    if (earliest) {
      years = now.getFullYear() - earliest.year;
      if (now.getMonth() + 1 < (earliest.month || 1)) years -= 1;
      if (years < 1) years = 1;
    }
    var stats = [
      { n: years, label: SL.years },
      { n: (d.work || []).length, label: L.work },
      { n: (d.projects || []).length, label: L.projects },
      { n: (d.languages || []).length, label: L.languages }
    ];
    var statsHtml = stats.map(function (s) {
      return '<div class="t6-stat"><span class="t6-stat-n">' + s.n + '</span>' +
        '<span class="t6-stat-l">' + esc(s.label) + '</span></div>';
    }).join('');

    /* ——— 页眉 + 领导力速览统计带（t6-top 整体不拆页） ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li>' + v + '</li>';
    }).join('');
    html += '<div class="t6-top">' +
      '<header class="t6-header">' +
      '<div class="t6-id">' +
      '<h1 class="t6-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t6-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t6-contact">' + contact + '</ul>' +
      '</header>' +
      '<div class="t6-stats">' +
      '<p class="t6-stats-title">' + esc(SL.band) + '</p>' +
      '<div class="t6-stats-grid">' + statsHtml + '</div>' +
      '</div>' +
      '</div>';

    /* ——— 个人总结（stdSection 骨架，便于分页与 ATS 提取） ——— */
    if (d.basics.summary) {
      html += ctx.stdSection('summary', L.summary,
        '<article class="r-item"><p class="t6-summary" style="margin:0">' +
        esc(d.basics.summary) + '</p></article>');
    }

    /* ——— 条目型章节 ——— */
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t6-skill">' +
            '<strong class="t6-skill-name">' + esc(it.title) + '</strong>' +
            '<span class="t6-skill-list">' + esc((it.keywords || []).join(' · ')) + '</span>' +
            '</article>';
        }
        if (sec.key === 'languages') {
          return '<article class="r-item t6-line">' +
            '<span class="t6-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
            '</span></article>';
        }
        var compact = (sec.key === 'certifications' || sec.key === 'awards');
        var head, body = '';
        if (compact) {
          head = '<div class="t6-line"><span class="t6-line-main"><strong>' + esc(it.title) +
            '</strong>' + (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') + '</span>' +
            '<span class="t6-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
        } else {
          head = '<div class="t6-item-head"><span class="t6-item-titles"><h3>' + esc(it.title) +
            '</h3><span class="t6-org">' + esc(it.subtitle) + '</span></span>' +
            '<span class="t6-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
          body = bullets(it) +
            (it.keywords && it.keywords.length
              ? '<p class="t6-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '');
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items);
    });

    return html;
  }
};
