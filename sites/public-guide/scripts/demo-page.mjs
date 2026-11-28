import {LABELS, STAGES} from '../src/demo-model.mjs';
import {renderStatistics} from '../src/demo-views.mjs';

export const DEMO_PATH = '/demo/applications/';

export const DEMO_VIEWS = new Map([
  ['statistics', '统计'],
  ['board', '看板'],
  ['table', '表格'],
  ['calendar', '日历'],
]);

export function renderDemoPage({records, reference}) {
  const channels = [...new Set(records.map(record => record.source))];
  return `<main id="main" class="demo-page shell">
    <header class="demo-intro">
      <div>
        <h1>看清每一份投递的进展</h1>
        <p>用 ${records.length} 条虚构记录，试试从追踪进度到复盘投递。</p>
      </div>
      <div class="demo-intro-actions">
        <a class="button" href="#application-demo">体验投递工作台</a>
        <a class="quiet-link" href="/guide/applications/">查看投递教程</a>
      </div>
    </header>

    <section id="application-demo" class="demo-desk" aria-labelledby="demo-desk-heading">
      <div class="demo-desk-heading">
        <h2 id="demo-desk-heading">投递工作台</h2>
        <p>虚构数据，基准日 <time datetime="${reference.slice(0, 10)}">${reference.slice(0, 10)}</time></p>
      </div>
      <div id="demo-controls" hidden>
        <div class="demo-filters">
          <label class="demo-query-control" for="demo-query">搜索岗位
            <input id="demo-query" type="search" placeholder="公司、岗位、城市或标签" autocomplete="off" maxlength="100">
          </label>
          <label for="demo-period">投递或建档时间
            <select id="demo-period">
              <option value="84">近 12 周</option><option value="30">近 30 天</option>
              <option value="7">近 7 天</option><option value="0">全部时间</option>
            </select>
          </label>
          <label for="demo-source">来源渠道
            <select id="demo-source"><option value="">全部渠道</option>${channels.map(channel => `<option>${channel}</option>`).join('')}</select>
          </label>
          <label for="demo-status">当前状态
            <select id="demo-status"><option value="">全部状态</option>${STAGES.map(status => `<option value="${status}">${LABELS[status]}</option>`).join('')}</select>
          </label>
          <button class="demo-button" type="button" id="demo-reset">重置演示</button>
        </div>
        <div class="demo-view-bar">
          <div class="demo-view-tabs" role="tablist" aria-label="投递视图">
            ${Array.from(DEMO_VIEWS, ([view, label], index) => `
              <button type="button" id="demo-tab-${view}" role="tab" aria-selected="${index === 0}"
                aria-controls="demo-panel-${view}" tabindex="${index === 0 ? 0 : -1}" data-view="${view}">${label}</button>`).join('')}
          </div>
          <p id="demo-sample-label" role="status"></p>
        </div>
      </div>
      <p id="demo-feedback" class="sr-only" role="status"></p>
      <p id="demo-unavailable" class="demo-caption" hidden>演示数据暂时无法加载。你可以刷新重试或查看<a href="/guide/applications/">投递教程</a>。</p>
      <noscript><p class="demo-caption">当前显示静态统计。启用 JavaScript 后可筛选、切换视图和编辑演示状态。</p></noscript>
      <div id="demo-content">
        ${Array.from(DEMO_VIEWS, ([view], index) => `
          <div id="demo-panel-${view}" role="tabpanel" aria-labelledby="demo-tab-${view}" tabindex="0"${index ? ' hidden' : ''}>
            ${index === 0 ? renderStatistics(records, reference, {interactive: false}) : ''}
          </div>`).join('')}
      </div>
      <aside class="demo-boundary">
        <p>演示使用虚构资料，状态改动只在当前页面生效。刷新或重置后恢复原始数据。</p>
        <a class="quiet-link" href="/guide/applications/">在 JDLens 中管理投递</a>
      </aside>
    </section>

    <dialog id="application-detail" class="demo-detail" aria-labelledby="application-detail-title">
      <form class="demo-close" method="dialog"><button class="demo-button" type="submit" autofocus>关闭详情</button></form>
      <div id="application-detail-body"></div>
    </dialog>
  </main>`;
}
