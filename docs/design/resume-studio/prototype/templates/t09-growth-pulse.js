/* 模板 09 · 增长看板 —— 渲染定义（render-core.js 契约） */
window.JD_TPL = {
  id: 'growth-pulse',
  name: '增长看板',
  scene: 'creative-product',
  columns: 1,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'low',
  supportedPaper: ['A4', 'Letter'],

  render: function (ctx) {
    var d = ctx.data, L = ctx.L, esc = ctx.esc;
    var html = '';

    /* ——— 数字片段加粗：先分段再逐段转义，避免命中 HTML 实体 ——— */
    var NUM_RE = /(\d+(?:[.,]\d+)*\s*(?:%|‰|万|ms|k|K|M|s|x|人|个|条|项|次|页|星|\+)?)/g;
    function escNum(s) {
      var out = '', last = 0, m;
      while ((m = NUM_RE.exec(s)) !== null) {
        out += esc(s.slice(last, m.index));
        out += '<strong class="t9-num">' + esc(m[0]) + '</strong>';
        last = m.index + m[0].length;
      }
      return out + esc(s.slice(last));
    }

    /* ——— KPI 横带：遍历 work 全部 bullets，正则提取「数字+%」，取前 4 ——— */
    var kpis = [];
    (d.work || []).forEach(function (w) {
      (w.bullets || []).forEach(function (b) {
        var rx = /\d+(?:\.\d+)?\s*%/g, m;
        while ((m = rx.exec(b)) !== null && kpis.length < 4) {
          kpis.push({ num: m[0].replace(/\s+/g, ''), src: w.subtitle });
        }
      });
    });

    /* ——— 页眉（姓名 / 头衔 / 联系行 / KPI 横带，整块 keep 在首页） ——— */
    var contact = ctx.contact(d.basics).map(function (c) {
      var v = esc(c.value);
      return c.href ? '<a href="' + esc(c.href) + '">' + v + '</a>' : v;
    }).join('<span class="t9-sep">·</span>');

    html += '<header class="t9-header r-keep">' +
      '<h1 class="t9-name">' + esc(d.basics.fullName) + '</h1>' +
      '<p class="t9-headline">' + esc(d.basics.headline) + '</p>' +
      '<p class="t9-contact">' + contact + '</p>';
    if (kpis.length) {
      html += '<div class="t9-kpis">' + kpis.map(function (k) {
        return '<div class="t9-kpi">' +
          '<span class="t9-kpi-num">' + esc(k.num) + '</span>' +
          '<span class="t9-kpi-src">' + esc(k.src) + '</span>' +
          '</div>';
      }).join('') + '</div>';
    }
    html += '</header>';

    /* ——— 个人总结 ——— */
    if (d.basics.summary) {
      html += '<section class="r-section" data-sec="summary">' +
        '<div class="r-sec-head"><h2>' + esc(L.summary) + '</h2></div>' +
        '<div class="r-items"><article class="r-item"><p class="t9-summary" style="margin:0">' +
        esc(d.basics.summary) + '</p></article></div></section>';
    }

    /* ——— 条目型章节 ——— */
    ctx.sections().forEach(function (sec) {
      var items = sec.items.map(function (it) {
        /* 技能：分组小标题 + 关键词纯文本（外层 3 列矩阵由 CSS 完成） */
        if (sec.key === 'skills') {
          return '<article class="r-item t9-skill">' +
            '<h3 class="t9-skill-name">' + esc(it.title) + '</h3>' +
            '<p class="t9-skill-kw">' + esc((it.keywords || []).join(' · ')) + '</p>' +
            '</article>';
        }
        /* 语言：紧凑行 */
        if (sec.key === 'languages') {
          return '<article class="r-item t9-line">' +
            '<span class="t9-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') +
            '</span></article>';
        }
        /* 证书 / 奖项：紧凑行 + 日期 */
        if (sec.key === 'certifications' || sec.key === 'awards') {
          return '<article class="r-item t9-line">' +
            '<span class="t9-line-main"><strong>' + esc(it.title) + '</strong>' +
            (it.subtitle ? '<span>' + esc(it.subtitle) + '</span>' : '') + '</span>' +
            '<span class="t9-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></article>';
        }
        /* 通用条目：职位 + 机构 + 日期；work 的 bullets 数字片段加粗 */
        var head = '<div class="t9-item-head"><span class="t9-titles"><h3>' + esc(it.title) + '</h3>' +
          (it.subtitle ? '<span class="t9-org">' + esc(it.subtitle) + '</span>' : '') +
          '</span><span class="t9-dates">' + ctx.dateRange(it, L, ctx.lang) + '</span></div>';
        var body = '';
        if (it.bullets && it.bullets.length) {
          var lis = it.bullets.map(function (b) {
            return '<li>' + (sec.key === 'work' ? escNum(b) : esc(b)) + '</li>';
          }).join('');
          body += '<div class="t9-item-body"><ul class="r-bullets">' + lis + '</ul></div>';
        }
        if (it.keywords && it.keywords.length) {
          body += '<p class="t9-kw">' + esc(it.keywords.join(' · ')) + '</p>';
        }
        return '<article class="r-item">' + head + body + '</article>';
      }).join('');
      html += ctx.stdSection(sec.key, sec.title, items,
        sec.key === 'skills' ? 't9-skills' : '');
    });

    return html;
  }
};
