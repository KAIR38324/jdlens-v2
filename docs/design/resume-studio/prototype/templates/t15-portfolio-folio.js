/* 模板 15 · 作品辑 —— 渲染定义（render-core.js 契约）
   创意作品风：顶部 accent 色带、项目 2 列卡片网格、技能 chips。
   语义阅读顺序 = DOM 顺序（页眉 → 联系 → 总结 → 经历 → 项目 → 教育 → 技能 → …），
   视觉装饰不改变提取顺序。 */
window.JD_TPL = {
  id: 'portfolio-folio',
  name: '作品辑',
  scene: 'creative-product',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'medium',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var html = '';

    /* ——— 顶部色带：姓名 + 角色 + 右侧装饰（纯 SVG，无外部资源） ——— */
    var deco = '<svg class="t15-band-deco" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.2"/>' +
      '<circle cx="60" cy="60" r="38" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 5"/>' +
      '<circle cx="60" cy="60" r="22" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="1.2"/>' +
      '<circle cx="60" cy="60" r="5" fill="#ffffff" fill-opacity=".9"/></svg>';
    html += '<div class="t15-band"><div class="t15-band-id">' +
      '<h1 class="t15-band-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t15-band-role">' + esc(d.basics.headline) + '</p>' +
      '</div>' + deco + '</div>';

    /* ——— 色带下横排联系 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>' : esc(c.value);
      return '<li><span class="t15-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    html += '<ul class="t15-contact r-keep">' + contact + '</ul>';

    /* ——— 个人总结（首字强调） ——— */
    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t15-summary">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    ctx.sections().forEach(function (sec) {
      /* 项目：两两成对，卡片网格，配对为分页原子 */
      if (sec.key === 'projects') {
        var pairs = [];
        for (var i = 0; i < sec.items.length; i += 2) pairs.push(sec.items.slice(i, i + 2));
        var items = pairs.map(function (pair) {
          var cards = pair.map(function (it) {
            var desc = (it.bullets && it.bullets.length) ? it.bullets[0] : it.subtitle;
            return '<div class="t15-card">' +
              '<div class="t15-card-top"><h3>' + esc(it.title) + '</h3>' +
              '<span class="t15-card-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
              (it.subtitle ? '<div class="t15-card-org">' + esc(it.subtitle) + '</div>' : '') +
              '<p class="t15-card-desc" style="margin:0">' + esc(desc) + '</p>' +
              (it.keywords && it.keywords.length
                ? '<div class="t15-tags">' + it.keywords.map(function (k) {
                    return '<span class="t15-tag">' + esc(k) + '</span>';
                  }).join('') + '</div>' : '') +
              '</div>';
          }).join('');
          return '<article class="r-item t15-pair">' + cards + '</article>';
        }).join('');
        html += ctx.stdSection(sec.key, sec.title, items, 't15-works');
        return;
      }

      var body = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t15-skill"><strong class="t15-skill-name">' + esc(it.title) +
            '</strong>' + ctx.chips(it.keywords) + '</article>';
        }
        if (sec.key === 'work') {
          return '<article class="r-item t15-job">' +
            '<div class="t15-job-head"><span class="t15-job-titles"><h3>' + esc(it.title) +
            '</h3><span class="t15-org">' + esc(it.subtitle) + '</span></span>' +
            '<span class="t15-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
            ctx.bullets(it, 'r-bullets t15-bullets') + '</article>';
        }
        /* 教育 / 证书 / 奖项 / 语言 / 自定义：紧凑行 */
        return '<article class="r-item t15-lineitem">' +
          '<div class="t15-line"><span class="t15-line-main"><strong>' + esc(it.title) + '</strong>' +
          (it.subtitle ? '<span class="t15-line-sub">' + esc(it.subtitle) + '</span>' : '') + '</span>' +
          '<span class="t15-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>' +
          ctx.bullets(it, 'r-bullets t15-bullets') + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, body);
    });

    return html;
  }
};
