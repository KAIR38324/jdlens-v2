/* 模板 02 · 衡仪经典（classic-balance）—— 居中对称式经典商务，单栏 */
window.JD_TPL = {
  id: 'classic-balance',
  name: '衡仪经典',
  scene: 'consulting',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc, html = '';

    /* 居中页眉：姓名（衬线）+ 职位 + 一行联系 */
    var line = ctx.contact(d.basics).map(function (c) {
      return esc(c.value);
    }).join('<span class="t2-dot">·</span>');
    html += '<header class="t2-header r-keep">' +
      '<h1 class="t2-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t2-headline">' + esc(d.basics.headline) + '</p>' +
      '<p class="t2-contact">' + line + '</p>' +
      '</header>';

    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item t2-summary">' +
        '<p>' + esc(d.basics.summary) + '</p></article></div></section>';
    }

    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t2-skill"><strong>' + esc(it.title) + '</strong>' +
            '<span>' + esc((it.keywords || []).join(' · ')) + '</span></article>';
        }
        if (sec.key === 'languages') {
          return '<article class="r-item t2-line">' +
            '<span class="t2-line-main"><strong>' + esc(it.title) + '</strong><span>' +
            esc(it.subtitle) + '</span></span></article>';
        }
        var compact = (sec.key === 'certifications' || sec.key === 'awards');
        var head, body = '';
        if (compact) {
          head = '<div class="t2-line"><span class="t2-line-main"><strong>' + esc(it.title) +
            '</strong><span>' + esc(it.subtitle) + '</span></span>' +
            '<span class="t2-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
        } else {
          head = '<div class="t2-item-head"><span class="t2-titles"><strong>' + esc(it.title) +
            '</strong><span class="t2-org">' + esc(it.subtitle) + '</span></span>' +
            '<span class="t2-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
          body = ctx.bullets(it) +
            (it.keywords && it.keywords.length
              ? '<p class="t2-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '');
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items);
    });

    return html;
  }
};
