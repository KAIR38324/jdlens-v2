/* 模板 01 · 墨线 ATS —— 渲染定义（render-core.js 契约） */
window.JD_TPL = {
  id: 'inkline-ats',
  name: '墨线 ATS',
  scene: 'ats',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var html = '';

    /* ——— 页眉 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li><span class="t1-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    html += '<header class="t1-header r-keep">' +
      '<div class="t1-id">' +
      '<h1 class="t1-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t1-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t1-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 个人总结（独立成节，便于 ATS 提取） ——— */
    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t1-summary" style="margin:0">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    /* ——— 条目型章节 ——— */
    var self = this;
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t1-skill">' +
            '<strong class="t1-skill-name">' + esc(it.title) + '</strong>' +
            '<span class="t1-skill-list">' + esc((it.keywords || []).join(' · ')) + '</span>' +
            '</article>';
        }
        if (sec.key === 'languages') {
          return '<article class="r-item t1-line">' +
            '<span class="t1-line-main"><strong>' + esc(it.title) + '</strong><span>' +
            esc(it.subtitle) + '</span></span></article>';
        }
        var compact = (sec.key === 'certifications' || sec.key === 'awards');
        var head, body = '';
        if (compact) {
          head = '<div class="t1-line"><span class="t1-line-main"><strong>' + esc(it.title) +
            '</strong><span>' + esc(it.subtitle) + '</span></span>' +
            '<span class="t1-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
        } else {
          head = '<div class="t1-item-head"><span class="t1-item-titles"><h3>' + esc(it.title) +
            '</h3><span class="t1-org">' + esc(it.subtitle) + '</span></span>' +
            '<span class="t1-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
          body = ctx.bullets(it) +
            (it.keywords && it.keywords.length
              ? '<p class="t1-kw"><strong>技术栈</strong>' + esc(it.keywords.join(' · ')) + '</p>' : '');
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items);
    });

    return html;
  }
};
