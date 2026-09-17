/* 模板 04 · 技档清单 —— 渲染定义（render-core.js 两栏契约）
   rail：技能分组 / 语言 / 证书 / 奖项；main：总结 / 经历 / 项目 / 教育（含 customSections）。
   标签全部走 ctx.L，日期走 ctx.dateRange，无硬编码中文。 */
window.JD_TPL = {
  id: 'stack-ledger',
  name: '技档清单',
  scene: 'engineering',
  columns: 2,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],
  twoColumn: true,

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;

    /* ——— 页眉（仅首页出现，render-core 负责） ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li><span class="t4-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    var header = '<header class="t4-header r-keep">' +
      '<div class="t4-id">' +
      '<h1 class="t4-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t4-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t4-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 条目渲染 ——— */
    function mainItem(it) {
      var head = '<div class="t4-item-head"><span class="t4-item-titles"><h3>' + esc(it.title) +
        '</h3><span class="t4-org">' + esc(it.subtitle) + '</span></span>' +
        '<span class="t4-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
      var kw = (it.keywords && it.keywords.length)
        ? '<p class="t4-kw">' + esc(it.keywords.join(' · ')) + '</p>'
        : '';
      return '<article class="r-item">' + head + ctx.bullets(it) + kw + '</article>';
    }
    function railSkill(it) {
      return '<article class="r-item t4-skill">' +
        '<h3 class="t4-skill-name">' + esc(it.title) + '</h3>' +
        '<p class="t4-skill-kw">' + esc((it.keywords || []).join(' · ')) + '</p>' +
        '</article>';
    }
    function railPair(it) { /* 语言：名称 + 水平 */
      return '<article class="r-item t4-rail-line"><strong>' + esc(it.title) +
        '</strong><span>' + esc(it.subtitle) + '</span></article>';
    }
    function railCert(it) { /* 证书 / 奖项：名称 + 颁发方 + 日期 */
      return '<article class="r-item t4-rail-cert">' +
        '<span class="t4-rail-cert-main"><strong>' + esc(it.title) + '</strong><span>' +
        esc(it.subtitle) + '</span></span>' +
        '<span class="t4-rail-date">' + ctx.dateRange(it, L, ctx.lang) + '</span></article>';
    }

    var rail = '', main = '';

    /* ——— 总结（main 顶部，独立成节） ——— */
    if (d.basics.summary) {
      main += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t4-summary">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    /* ——— 章节分区：rail 放技能/语言/证书/奖项，其余进 main ——— */
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') return railSkill(it);
        if (sec.key === 'languages') return railPair(it);
        if (sec.key === 'certifications' || sec.key === 'awards') return railCert(it);
        return mainItem(it);
      }).join('');
      var secHtml = ctx.stdSection(sec.key, sec.title, items);
      if (sec.key === 'skills' || sec.key === 'languages' ||
          sec.key === 'certifications' || sec.key === 'awards') {
        rail += secHtml;
      } else {
        main += secHtml;
      }
    });

    return { header: header, rail: rail, main: main };
  }
};
