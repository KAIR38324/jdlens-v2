/* 模板 13 · 寰文（global-english）—— 渲染定义（render-core.js 契约）
   单栏国际英文风；所有标签取自 ctx.L，日期一律 ctx.dateRange（按 lang 切 en-US 格式）。 */
window.JD_TPL = {
  id: 't13-global-english',
  name: '寰文',
  scene: 'international-bilingual',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var langCls = ctx.lang === 'en-US' ? 't13-en' : '';
    var html = '';

    /* ——— 页眉：居中姓名（Evan 式大写小距）+ 标题 + 地址前置的一行联系信息 ——— */
    var b = d.basics;
    var parts = [];
    if (b.location) parts.push({ value: b.location });
    if (b.email) parts.push({ value: b.email, href: 'mailto:' + b.email });
    if (b.phone) parts.push({ value: b.phone, href: 'tel:' + b.phone.replace(/\s/g, '') });
    (b.links || []).forEach(function (l) {
      parts.push({ value: l.url.replace(/^https?:\/\//, ''), href: l.url });
    });
    var contact = parts.map(function (p, i) {
      var v = p.href
        ? '<a href="' + esc(p.href) + '">' + esc(p.value) + '</a>'
        : esc(p.value);
      return (i ? '<span class="tg-sep" aria-hidden="true"></span>' : '') +
        '<span class="tg-c-item">' + v + '</span>';
    }).join('');

    html += '<header class="tg-header r-keep' + (langCls ? ' ' + langCls : '') + '">' +
      '<h1 class="tg-name">' + esc(b.fullName) + '</h1>' +
      (b.headline ? '<p class="tg-headline">' + esc(b.headline) + '</p>' : '') +
      (contact ? '<p class="tg-contact">' + contact + '</p>' : '') +
      '</header>';

    /* ——— 个人总结（stdSection 骨架） ——— */
    if (b.summary) {
      html += ctx.stdSection('summary', L.summary,
        '<article class="r-item"><p class="tg-summary">' + esc(b.summary) + '</p></article>',
        langCls || null);
    }

    /* ——— 条目型章节 ——— */
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item tg-skill">' +
            '<strong class="tg-skill-name">' + esc(it.title) + '</strong>' +
            '<span class="tg-skill-list">' + esc((it.keywords || []).join(' · ')) + '</span>' +
            '</article>';
        }
        var dates = ctx.dateRange(it, L, ctx.lang);
        var compact = (sec.key === 'certifications' || sec.key === 'awards' ||
          sec.key === 'languages');
        var head, body = '';
        if (compact) {
          head = '<div class="tg-line"><span class="tg-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span class="tg-line-sub">' + esc(it.subtitle) + '</span>' : '') +
            '</span>' +
            (dates ? '<span class="tg-dates">' + esc(dates) + '</span>' : '') +
            '</div>';
        } else {
          head = '<div class="tg-item-head"><div class="tg-item-titles"><h3>' + esc(it.title) + '</h3>' +
            (it.subtitle ? '<span class="tg-org">' + esc(it.subtitle) + '</span>' : '') +
            '</div>' +
            '<span class="tg-dates">' + esc(dates) + '</span></div>';
          body = ctx.bullets(it) +
            (it.keywords && it.keywords.length
              ? '<p class="tg-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '');
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items, langCls || null);
    });

    return html;
  }
};
