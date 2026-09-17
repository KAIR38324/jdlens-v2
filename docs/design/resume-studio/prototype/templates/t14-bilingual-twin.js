/* 模板 14 · 同衡 —— 中英镜像双栏（render-core.js 两栏契约）
   左栏中文（standard 数据集），右栏英文（english 数据集，同一事实）。
   本原型用两份匿名数据集模拟 language=mixed 的双语内容；
   生产中由同一份简历的双语字段驱动，模板只负责镜像版式。
   ATS 风险中：阅读顺序为左栏完整 → 右栏完整。 */
window.JD_TPL = {
  id: 'bilingual-twin',
  name: '同衡',
  scene: 'international-bilingual',
  columns: 2,
  languages: ['zh-CN', 'en-US', 'mixed'],
  density: 'medium',
  atsRisk: 'medium',
  supportedPaper: ['A4', 'Letter'],
  twoColumn: true,

  render: function (ctx) {
    var esc = ctx.esc;
    var DS = window.JD_DATASETS, LB = window.JD_LABELS;
    /* 左栏跟随 ?data（默认 standard），右栏恒为同一事实的英文数据集 */
    var zh = (ctx.params.data && DS[ctx.params.data] && ctx.params.data !== 'english')
      ? DS[ctx.params.data] : DS.standard;
    var en = DS.english;
    var Lzh = LB[zh.meta.lang] || LB['zh-CN'], Len = LB['en-US'];

    /* ——— 单栏渲染器：同一套逻辑分别渲染中/英两栏（镜像对称） ——— */
    function col(data, L, lang) {
      var html = '';
      if (data.basics.summary) {
        html += ctx.stdSection('summary', L.summary,
          '<article class="r-item"><p class="t14-summary">' + esc(data.basics.summary) + '</p></article>');
      }
      ctxSections(data, L, lang).forEach(function (sec) {
        var items = sec.items.map(function (it) {
          if (sec.key === 'skills') {
            return '<article class="r-item t14-skill"><strong>' + esc(it.title) + '</strong>' +
              '<span>' + esc((it.keywords || []).join(' · ')) + '</span></article>';
          }
          if (sec.key === 'languages') {
            return '<article class="r-item t14-line"><span class="t14-line-main"><strong>' +
              esc(it.title) + '</strong><span>' + esc(it.subtitle) + '</span></span></article>';
          }
          var head = '<div class="t14-item-head"><span class="t14-titles"><h3>' + esc(it.title) +
            '</h3><span class="t14-org">' + esc(it.subtitle) + '</span></span>' +
            '<span class="t14-dates">' + esc(ctx.dateRange(it, L, lang)) + '</span></div>';
          var body = ctx.bullets(it) +
            (it.keywords && it.keywords.length && sec.key !== 'skills'
              ? '<p class="t14-kw">' + esc(it.keywords.join(' · ')) + '</p>' : '');
          return '<article class="r-item">' + head + body + '</article>';
        }).join('');
        html += ctx.stdSection(sec.key, sec.title, items);
      });
      return html;

      function ctxSections(data, L, lang) {
        /* 与 render-core JD.sections 相同的默认顺序，但按本栏语言取标签 */
        var list = [];
        ['work', 'projects', 'education', 'skills', 'certifications', 'awards', 'languages']
          .forEach(function (k) {
            if (data[k] && data[k].length) list.push({ key: k, title: L[k], items: data[k] });
          });
        (data.customSections || []).forEach(function (cs) {
          if (cs.items && cs.items.length) list.push({ key: cs.sectionId, title: cs.title, items: cs.items });
        });
        return list;
      }
    }

    /* ——— 全宽双语页眉 ——— */
    var header = '<header class="t14-header r-keep">' +
      '<div class="t14-names"><span class="t14-name-zh">' + esc(zh.basics.fullName) + '</span>' +
      '<span class="t14-name-sep">·</span>' +
      '<span class="t14-name-en">' + esc(en.basics.fullName) + '</span></div>' +
      '<div class="t14-headlines"><span>' + esc(zh.basics.headline) + '</span>' +
      '<span class="t14-headline-sep">/</span><span>' + esc(en.basics.headline) + '</span></div>' +
      '<div class="t14-contact">' +
      (zh.basics.location ? '<span>' + esc(zh.basics.location) + '</span>' : '') +
      (zh.basics.phone ? '<span>' + esc(zh.basics.phone) + '</span>' : '') +
      (zh.basics.email ? '<span>' + esc(zh.basics.email) + '</span>' : '') +
      (zh.basics.links || []).map(function (l) {
        return '<span><a href="' + esc(l.url) + '">' + esc(l.url.replace(/^https?:\/\//, '')) + '</a></span>';
      }).join('') +
      '</div>' +
      '</header>';

    /* 左栏中文、右栏英文；分隔线由 CSS 绘于右栏左侧 */
    return { header: header, rail: col(zh, Lzh, 'zh-CN'), main: col(en, Len, 'en-US') };
  }
};
