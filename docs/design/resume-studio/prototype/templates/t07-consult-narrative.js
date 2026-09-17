/* 模板 07 · 析策 —— 渲染定义（render-core.js 契约） */
window.JD_TPL = {
  id: 'consult-narrative',
  name: '析策',
  scene: 'consulting',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    document.documentElement.setAttribute('lang', ctx.lang);

    /* 句中数字加粗；URL 内的数字保持原样（压力数据的长链接） */
    function boldNums(text) {
      return text.replace(/(\d[\d.,%]*)/g, '<strong class="t7-num">$1</strong>');
    }
    function rich(s) {
      var out = '', last = 0, m;
      var re = /https?:\/\/[^\s）)〉」】]+/g;
      while ((m = re.exec(s))) {
        out += boldNums(esc(s.slice(last, m.index)));
        out += esc(m[0]);
        last = m.index + m[0].length;
      }
      return out + boldNums(esc(s.slice(last)));
    }
    /* 末条 bullet 视为「结果」：强调边 + 数字加粗 */
    function bulletsHtml(it) {
      var bs = it.bullets || [];
      if (!bs.length) return '';
      var lis = bs.map(function (b, i) {
        var cls = (i === bs.length - 1) ? ' class="t7-result"' : '';
        return '<li' + cls + '>' + rich(b) + '</li>';
      }).join('');
      return '<ul class="t7-bullets">' + lis + '</ul>';
    }

    var html = '';

    /* ——— 页眉 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li><span class="t7-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    html += '<header class="t7-header r-keep">' +
      '<div class="t7-id">' +
      '<h1 class="t7-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t7-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t7-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 个人总结：左粗竖线引用块 ——— */
    if (d.basics.summary) {
      html += ctx.stdSection('summary', L.summary,
        '<article class="r-item"><p class="t7-quote">' +
        esc(d.basics.summary) + '</p></article>');
    }

    /* ——— 条目型章节 ——— */
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t7-skill">' +
            '<strong class="t7-skill-name">' + esc(it.title) + '</strong>' +
            '<span class="t7-skill-list">' + esc((it.keywords || []).join(' · ')) + '</span>' +
            '</article>';
        }
        var dates = ctx.dateRange(it, L, ctx.lang);
        var datesHtml = dates ? '<span class="t7-dates">' + esc(dates) + '</span>' : '';
        var hasBody = (it.bullets && it.bullets.length) ||
          (it.keywords && it.keywords.length);
        if (!hasBody) {
          /* 证书 / 奖项 / 语言 / 分享与演讲等单行条目 */
          return '<article class="r-item t7-line">' +
            '<span class="t7-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
            '</span>' + datesHtml + '</article>';
        }
        var kw = (it.keywords && it.keywords.length)
          ? '<p class="t7-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '';
        return '<article class="r-item">' +
          '<div class="t7-item-head"><span class="t7-item-titles"><h3>' + esc(it.title) +
          '</h3>' + (it.subtitle ? '<span class="t7-org">' + esc(it.subtitle) + '</span>' : '') +
          '</span>' + datesHtml + '</div>' +
          bulletsHtml(it) + kw +
          '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items);
    });

    return html;
  }
};
