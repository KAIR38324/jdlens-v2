/* 模板 03 · 雅正文韵 —— 渲染定义（render-core.js 契约） */
window.JD_TPL = {
  id: 'han-elegant',
  name: '雅正文韵',
  scene: 'consulting',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'low',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var joiner = ctx.lang === 'en-US' ? ' · ' : '、';
    var html = '';

    /* ——— 笺纸页眉：姓名 + 头衔 + 一行联系 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>' : esc(c.value);
      return '<li>' + v + '</li>';
    }).join('');
    html += '<header class="t3-header r-keep">' +
      '<h1 class="t3-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t3-headline">' + esc(d.basics.headline) + '</p>' +
      '<ul class="t3-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 个人总结：首行缩进两字符 ——— */
    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t3-summary">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t3-skill">' +
            '<strong class="t3-skill-name">' + esc(it.title) + '</strong>' +
            '<span class="t3-skill-list">' + esc((it.keywords || []).join(joiner)) + '</span>' +
            '</article>';
        }
        if (sec.key === 'languages' || sec.key === 'certifications' || sec.key === 'awards') {
          return '<article class="r-item t3-line">' +
            '<span class="t3-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') + '</span>' +
            '<span class="t3-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></article>';
        }
        var head = '<div class="t3-item-head"><span class="t3-titles"><h3>' + esc(it.title) +
          '</h3>' + (it.subtitle ? '<span class="t3-org">' + esc(it.subtitle) + '</span>' : '') +
          '</span><span class="t3-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>';
        var bullets = (it.bullets && it.bullets.length)
          ? '<ul class="r-bullets t3-bullets">' + it.bullets.map(function (b) {
              return '<li>' + esc(b) + '</li>';
            }).join('') + '</ul>' : '';
        var kw = (it.keywords && it.keywords.length)
          ? '<p class="t3-kw">' + esc(it.keywords.join(joiner)) + '</p>' : '';
        return '<article class="r-item">' + head + bullets + kw + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items);
    });

    return html;
  }
};
