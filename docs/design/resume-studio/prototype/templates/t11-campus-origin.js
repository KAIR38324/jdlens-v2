/* 模板 11 · 启程 —— 渲染定义（render-core.js 契约）
   校园招聘风：教育 → 项目 → 实习(工作) → 技能 → 语言 自定义顺序；
   页眉下「求职意向」行渲染 targetRoles。 */
(function () {
  'use strict';

  /* 页眉局部标签（按数据语言切换，不硬编码单一语种） */
  var LOCAL = {
    'zh-CN': { objective: '求职意向', cont: '（续）' },
    'en-US': { objective: 'Job Objective', cont: ' (cont.)' },
    'mixed': { objective: '求职意向', cont: '（续）' }
  };

  var KNOWN = { work: 1, projects: 1, education: 1, skills: 1, languages: 1, certifications: 1, awards: 1 };

  window.JD_TPL = {
    id: 't11-campus-origin',
    name: '启程',
    scene: 'campus-academic',
    columns: 1,
    languages: ['zh-CN', 'en-US', 'mixed'],
    density: 'medium',
    atsRisk: 'low',
    supportedPaper: ['A4', 'Letter'],

    render: function (ctx) {
      var d = ctx.data, L = ctx.L, esc = ctx.esc;
      var Lt = LOCAL[ctx.lang] || LOCAL['zh-CN'];
      var html = '';

      /* ——— 页眉：身份行 + 求职意向条 + 简介 ——— */
      var contact = ctx.contact(d.basics).map(function (c) {
        var v = c.href ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>' : esc(c.value);
        return '<li>' + v + '</li>';
      }).join('');
      var roles = (d.targetRoles || []).map(esc).join(' / ');

      html += '<header class="t11-header r-keep">' +
        '<div class="t11-head-row">' +
        '<div class="t11-id">' +
        '<h1 class="t11-name">' + esc(d.basics.fullName) + '</h1>' +
        '<p class="t11-headline">' + esc(d.basics.headline) + '</p>' +
        '</div>' +
        '<ul class="t11-contact">' + contact + '</ul>' +
        '</div>';
      if (roles) {
        html += '<p class="t11-objective"><span class="t11-obj-label">' + esc(Lt.objective) +
          '</span><span class="t11-obj-roles">' + roles + '</span></p>';
      }
      if (d.basics.summary) {
        html += '<p class="t11-summary">' + esc(d.basics.summary) + '</p>';
      }
      html += '</header>';

      /* ——— 章节自定义顺序：教育 → 项目 → 工作(实习) → 其余默认序 → 语言收尾 ——— */
      var all = ctx.sections();
      var secs = {};
      all.forEach(function (s) { secs[s.key] = s; });
      var ordered = [];
      ['education', 'projects', 'work'].forEach(function (k) {
        if (secs[k]) ordered.push(secs[k]);
      });
      all.forEach(function (s) {
        if (ordered.indexOf(s) < 0 && s.key !== 'languages') ordered.push(s);
      });
      if (secs.languages) ordered.push(secs.languages);

      ordered.forEach(function (sec) {
        var items = sec.items.map(function (it) {
          if (sec.key === 'skills') {
            return '<article class="r-item t11-skill">' +
              '<strong class="t11-skill-name">' + esc(it.title) + '</strong>' +
              '<span class="t11-skill-list">' + esc((it.keywords || []).join(' · ')) + '</span>' +
              '</article>';
          }
          if (sec.key === 'languages') {
            return '<article class="r-item t11-line">' +
              '<span class="t11-line-main"><strong>' + esc(it.title) + '</strong>' +
              (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
              '</span></article>';
          }
          var compact = !KNOWN[sec.key] || sec.key === 'certifications' || sec.key === 'awards';
          if (compact) {
            return '<article class="r-item t11-line">' +
              '<span class="t11-line-main"><strong>' + esc(it.title) + '</strong>' +
              (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
              '</span>' +
              '<span class="t11-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></article>';
          }
          var head = '<div class="t11-item-head"><span class="t11-titles"><h3>' + esc(it.title) + '</h3>' +
            (it.subtitle ? '<span class="t11-org">' + esc(it.subtitle) + '</span>' : '') +
            '</span><span class="t11-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
          var body = ctx.bullets(it) +
            (it.keywords && it.keywords.length
              ? '<p class="t11-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '');
          return '<article class="r-item">' + head + body + '</article>';
        }).join('');

        /* 栏目标题携带跨页「续」文案（分页器克隆 r-sec-cont 时保留 data-cont） */
        html += ctx.stdSection(sec.key, sec.title, items)
          .replace('<div class="r-sec-head">',
            '<div class="r-sec-head" data-cont="' + esc(Lt.cont) + '">');
      });

      return html;
    }
  };
})();
