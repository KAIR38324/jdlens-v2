/* 模板 10 · 业绩罗盘 —— 渲染定义（render-core.js 契约）
   两栏：rail 放技能/证书/奖项/语言/教育摘要，main 放总结/经历/项目 */
window.JD_TPL = {
  id: 'sales-compass',
  name: '业绩罗盘',
  scene: 'consulting',
  columns: 2,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],
  twoColumn: true,

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;

    /* ——— 联系信息图标（内联 SVG，currentColor 随上下文着色） ——— */
    var SVG_OPEN = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">';
    var ICONS = {
      email: SVG_OPEN + '<rect x="2" y="3.5" width="12" height="9" rx="1.2"/><path d="M2.6 4.6 8 8.9l5.4-4.3"/></svg>',
      phone: SVG_OPEN + '<path d="M4.2 2.5h2l1.2 3-1.5 1.1a8.6 8.6 0 0 0 3.5 3.5l1.1-1.5 3 1.2v1.9a1.4 1.4 0 0 1-1.5 1.4C7 13 3 9 2.7 4.1a1.4 1.4 0 0 1 1.5-1.6Z"/></svg>',
      pin: SVG_OPEN + '<path d="M8 13.8S4 10.4 4 7.4A4 4 0 0 1 12 7.4c0 3-4 6.4-4 6.4Z"/><circle cx="8" cy="7.3" r="1.4"/></svg>',
      link: SVG_OPEN + '<path d="M6.7 9.3a2.7 2.7 0 0 0 3.8 0l1.9-1.9a2.7 2.7 0 0 0-3.8-3.8l-1 1"/><path d="M9.3 6.7a2.7 2.7 0 0 0-3.8 0l-1.9 1.9a2.7 2.7 0 0 0 3.8 3.8l1-1"/></svg>'
    };
    function iconFor(c) {
      if (c.href && c.href.indexOf('mailto:') === 0) return ICONS.email;
      if (c.href && c.href.indexOf('tel:') === 0) return ICONS.phone;
      if (c.external) return ICONS.link;
      return ICONS.pin;
    }

    /* ——— 工作经历 bullets：数字片段自动加粗（URL 片段整体保护，避免破坏链接） ——— */
    function boldNums(escaped) {
      return escaped.split(/(https?:\/\/\S+)/).map(function (part, i) {
        if (i % 2 === 1) return part;
        return part.replace(
          /(\d+(?:\.\d+)?(?:,\d{3})*(?:\s?(?:%|s|ms|万|亿|k|K|w|W|人|条|个|页|倍|项|次|年|月|天|fps|FPS|x|×)\+?|\+))/g,
          '<strong class="t10-num">$1</strong>'
        );
      }).join('');
    }
    function workBullets(it) {
      if (!it.bullets || !it.bullets.length) return '';
      var lis = it.bullets.map(function (b) { return '<li>' + boldNums(esc(b)) + '</li>'; }).join('');
      return '<ul class="r-bullets t10-bullets">' + lis + '</ul>';
    }
    function kwLine(it) {
      return (it.keywords && it.keywords.length)
        ? '<p class="t10-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '';
    }
    function itemHead(it) {
      return '<div class="t10-item-head"><span class="t10-titles"><h3>' + esc(it.title) +
        '</h3><span class="t10-org">' + esc(it.subtitle) + '</span></span>' +
        '<span class="t10-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></div>';
    }

    /* ——— 页眉：姓名 + 联系行 + 深色通栏横带（headline + targetRoles 反白） ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<span class="t10-contact-item">' + iconFor(c) + '<span>' + v + '</span></span>';
    }).join('');
    var header =
      '<header class="t10-header r-keep">' +
        '<h1 class="t10-name"><svg class="t10-needle" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
          '<path d="M10 1.6 12.5 10 10 18.4 7.5 10Z" fill="currentColor"/>' +
          '<path d="M10 1.6 12.5 10H7.5Z" fill="#ffffff" opacity=".38"/></svg>' +
          esc(d.basics.fullName) + '</h1>' +
        '<div class="t10-contact">' + contact + '</div>' +
        '<div class="t10-band"><span class="t10-band-headline">' + esc(d.basics.headline) + '</span>' +
        '<span class="t10-band-roles">' + esc(d.targetRoles.join(' / ')) + '</span></div>' +
      '</header>';

    /* ——— 章节：main 放总结/经历/项目/自定义节，rail 放技能/证书/奖项/语言 ——— */
    var railHtml = '', mainHtml = '';
    if (d.basics.summary) {
      mainHtml += ctx.stdSection('summary', L.summary,
        '<article class="r-item"><p class="t10-summary">' + esc(d.basics.summary) + '</p></article>');
    }
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        if (sec.key === 'skills') {
          return '<article class="r-item t10-skill">' +
            '<h3 class="t10-skill-name">' + esc(it.title) + '</h3>' +
            '<p class="t10-skill-kw">' + esc((it.keywords || []).join(' · ')) + '</p></article>';
        }
        if (sec.key === 'languages') {
          return '<article class="r-item t10-line"><span class="t10-line-main"><strong>' +
            esc(it.title) + '</strong><span>' + esc(it.subtitle) + '</span></span></article>';
        }
        if (sec.key === 'certifications' || sec.key === 'awards') {
          return '<article class="r-item t10-line"><span class="t10-line-main"><strong>' +
            esc(it.title) + '</strong><span>' + esc(it.subtitle) + '</span></span>' +
            '<span class="t10-dates">' + esc(ctx.dateRange(it, L, ctx.lang)) + '</span></article>';
        }
        var body = (sec.key === 'work' ? workBullets(it) : ctx.bullets(it, 't10-bullets')) + kwLine(it);
        return '<article class="r-item">' + itemHead(it) + body + '</article>';
      }).join('');
      var block = ctx.stdSection(sec.key, sec.title, items);
      if (sec.key === 'skills' || sec.key === 'certifications' ||
          sec.key === 'awards' || sec.key === 'languages') {
        railHtml += block;
      } else if (sec.key !== 'education') {
        mainHtml += block;
      }
    });

    /* ——— rail 教育：完整渲染全部条目（不丢字段），紧凑行式 ——— */
    if (d.education && d.education.length) {
      var eduItems = d.education.map(function (edu) {
        return '<article class="r-item t10-line t10-edu"><span class="t10-line-main"><strong>' +
          esc(edu.title) + '</strong><span>' + esc(edu.subtitle) + '</span></span>' +
          '<span class="t10-dates">' + esc(ctx.dateRange(edu, L, ctx.lang)) + '</span></article>';
      }).join('');
      railHtml += ctx.stdSection('education', L.education, eduItems);
    }

    return { header: header, rail: railHtml, main: mainHtml };
  }
};
