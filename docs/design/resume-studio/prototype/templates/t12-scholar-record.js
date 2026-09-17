/* 模板 12 · 学术志 —— 渲染定义（render-core.js 契约）
   单栏 · 教育置前 · summary 作「研究方向」引用段落 · projects 作编号「代表作」 */
window.JD_TPL = {
  id: 'scholar-record',
  name: '学术志',
  scene: 'campus-academic',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'low',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc, lang = ctx.lang;
    document.documentElement.lang = lang; /* 供 :lang() 切换「续」标记 */

    /* 设计规格小节标签：随数据语言切换，避免单一语言硬编码 */
    function t12Label(zh, en) { return lang === 'en-US' ? en : zh; }

    var html = '';

    /* ——— 页眉 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<span>' + v + '</span>';
    }).join('');
    html += '<header class="t12-head r-keep">' +
      '<h1 class="t12-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t12-headline">' + esc(d.basics.headline) + '</p>' +
      (contact ? '<p class="t12-contact">' + contact + '</p>' : '') +
      '<div class="t12-head-rule" aria-hidden="true"></div>' +
      '</header>';

    /* ——— 研究方向：summary 改为引用段落 ——— */
    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(t12Label('研究方向', 'Research Interests')) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t12-quote">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    /* ——— 章节排序：education 置前，projects 次位后移，自定义节保持原序随尾 ——— */
    var secs = ctx.sections();
    var order = ['education', 'work', 'projects', 'skills', 'certifications', 'awards', 'languages'];
    secs.sort(function (a, b) {
      var ia = order.indexOf(a.key), ib = order.indexOf(b.key);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });

    secs.forEach(function (sec) {
      var isPub = sec.key === 'projects';
      var items = sec.items.map(function (it, i) {
        if (sec.key === 'skills') {
          var kws = (it.keywords || []).join(' · ');
          return '<article class="r-item t12-skill"><strong class="t12-skill-name">' +
            esc(it.title) + '</strong>' +
            (kws ? '<span class="t12-skill-list">' + esc(kws) + '</span>' : '') +
            '</article>';
        }
        if (sec.key === 'languages') {
          return '<article class="r-item t12-line"><span class="t12-line-main"><strong>' +
            esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
            '</span></article>';
        }
        if (sec.key === 'certifications' || sec.key === 'awards') {
          return '<article class="r-item"><div class="t12-line"><span class="t12-line-main"><strong>' +
            esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
            '</span><span class="t12-dates">' + ctx.dateRange(it, L, lang) + '</span></div></article>';
        }
        var head = '<div class="t12-item-head"><span class="t12-item-titles"><h3>' + esc(it.title) +
          '</h3>' +
          (it.subtitle ? '<span class="t12-org">' + esc(it.subtitle) + '</span>' : '') +
          '</span><span class="t12-dates">' + ctx.dateRange(it, L, lang) + '</span></div>';
        var body = ctx.bullets(it);
        if (isPub) {
          /* 代表作：编号悬挂缩进 */
          return '<article class="r-item t12-pub">' +
            '<span class="t12-pub-num">[' + (i + 1) + ']</span>' +
            '<div class="t12-pub-body">' + head + body + '</div></article>';
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      var title = isPub ? t12Label('代表作', 'Selected Works') : sec.title;
      html += ctx.stdSection(sec.key, title, items);
    });

    return html;
  }
};
