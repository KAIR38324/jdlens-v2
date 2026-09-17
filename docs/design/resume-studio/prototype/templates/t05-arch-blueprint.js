/* 模板 05 · 架构图谱 —— 渲染定义（render-core.js 契约）
   双栏工程版式：右栏浅色图纸栏（边框术语块矩阵），主栏 2pt 竖向时间线 */
window.JD_TPL = {
  id: 'arch-blueprint',
  name: '架构图谱',
  scene: 'engineering',
  columns: 2,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],
  twoColumn: true,

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;

    /* ——— 页眉：姓名 + 等宽职位签名 + 等宽联系块 ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = c.href
        ? '<a href="' + esc(c.href) + '">' + esc(c.value) + '</a>'
        : esc(c.value);
      return '<li><span class="t5-c-label">' + esc(c.label) + '</span>' + v + '</li>';
    }).join('');
    var header = '<header class="t5-header r-keep">' +
      '<div class="t5-id">' +
      '<h1 class="t5-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t5-headline">' + esc(d.basics.headline) + '</p>' +
      '</div>' +
      '<ul class="t5-contact">' + contact + '</ul>' +
      '</header>';

    /* ——— 主栏 / 右栏章节划分 ——— */
    var railKeys = ['skills', 'certifications', 'awards', 'languages'];
    var mainHtml = '', railHtml = '';

    /* 个人总结：「架构愿景」式引用块（左侧粗竖线） */
    if (d.basics.summary) {
      mainHtml += ctx.stdSection('summary', L.summary,
        '<article class="r-item"><blockquote class="t5-vision">' +
        esc(d.basics.summary) + '</blockquote></article>',
        't5-sumsec');
    }

    ctx.sections().forEach(function (sec) {
      var isRail = railKeys.indexOf(sec.key) >= 0;
      var items = sec.items.map(function (it) {
        /* 右栏：技能组 → 边框术语块矩阵 */
        if (sec.key === 'skills') {
          var terms = (it.keywords || []).map(function (k) {
            return '<span class="t5-term">' + esc(k) + '</span>';
          }).join('');
          return '<article class="r-item t5-skillgroup">' +
            '<h3 class="t5-skillgroup-name">' + esc(it.title) + '</h3>' +
            '<p class="t5-terms">' + terms + '</p>' +
            '</article>';
        }
        /* 右栏：语言行 */
        if (sec.key === 'languages') {
          return '<article class="r-item t5-lang"><strong>' + esc(it.title) + '</strong>' +
            '<span>' + esc(it.subtitle) + '</span></article>';
        }
        /* 右栏：证书 / 奖项紧凑行 */
        if (sec.key === 'certifications' || sec.key === 'awards') {
          return '<article class="r-item t5-rail-line">' +
            '<div class="t5-rail-line-head"><strong>' + esc(it.title) + '</strong>' +
            '<span class="t5-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>' +
            (it.subtitle ? '<div class="t5-rail-line-sub">' + esc(it.subtitle) + '</div>' : '') +
            '</article>';
        }
        /* 主栏条目：经历 / 项目 / 教育 / 自定义（分享与演讲等） */
        var body = ctx.bullets(it);
        if (it.keywords && it.keywords.length) {
          body += '<p class="t5-stack">' + esc(it.keywords.join(' · ')) + '</p>';
        }
        /* 关键系统名（项目标题）用等宽字体 */
        var titleCls = sec.key === 'projects' ? ' class="t5-system"' : '';
        return '<article class="r-item' + (it.current ? ' t5-now' : '') + '">' +
          '<div class="t5-item-head"><span class="t5-titles"><h3' + titleCls + '>' +
          esc(it.title) + '</h3><span class="t5-org">' + esc(it.subtitle) + '</span></span>' +
          '<span class="t5-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>' +
          body + '</article>';
      }).join('');
      /* 经历区（工作/项目/自定义节）挂时间线；教育保持平铺 */
      var cls = isRail ? 't5-railsec' : (sec.key === 'education' ? '' : 't5-timeline');
      var secHtml = ctx.stdSection(sec.key, sec.title, items, cls);
      if (isRail) railHtml += secHtml; else mainHtml += secHtml;
    });

    return { header: header, rail: railHtml, main: mainHtml };
  }
};
