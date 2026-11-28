import {LABELS, STAGES, computeStats, rate} from './demo-model.mjs';

const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);
const shortDate = iso => iso.slice(5, 10).replace('-', '/');
const DAY = 86_400_000;
export const PAGE_SIZE = 12;

const statusLabel = status => `<span class="demo-status demo-status-${status}">${LABELS[status]}</span>`;
const recordAttributes = record => `data-record="${escape(record.id)}"`;
const percentage = (count, total) => total ? `${rate(count, total)}%` : '—';
const smallSample = count => count > 0 && count < 5 ? '<span class="demo-low-sample">小样本</span>' : '';

function recordButton(record) {
  return `<button type="button" class="demo-record-button" ${recordAttributes(record)}>
    <strong>${escape(record.company)}</strong><span>${escape(record.role)}</span>
  </button>`;
}

export function renderEmpty() {
  return `<section class="demo-empty">
    <h3>没有符合筛选的投递</h3>
    <p>可以更换关键词、时间范围、渠道或状态。</p>
    <button class="demo-button" type="button" data-action="clear">清除筛选</button>
  </section>`;
}

const series = [
  ['applied', '投递／建档'],
  ['interviews', '面试'],
  ['offers', 'Offer'],
];

function renderTrend(weeks) {
  const maximum = Math.max(1, ...weeks.flatMap(week => series.map(([key]) => week[key])));
  return `<section class="demo-panel demo-trend-panel" aria-labelledby="demo-trend-heading">
    <h3 id="demo-trend-heading">近 12 周趋势</h3>
    <ul class="demo-trend-legend">${series.map(([key, label]) =>
      `<li><span class="demo-swatch demo-series-${key}" aria-hidden="true"></span>${label}</li>`).join('')}</ul>
    <div class="demo-trend" role="img" aria-label="近十二周投递、面试和 Offer 次数。具体数值见趋势数据表。">
      <div class="demo-trend-units" aria-hidden="true"><span>${maximum} 次</span><span>0</span></div>
      <div class="demo-trend-weeks" aria-hidden="true">${weeks.map((week, index) => `
        <div class="demo-trend-week">
          <div class="demo-trend-bars">${series.map(([key, label]) =>
            `<span class="demo-series-${key}" style="--value:${week[key] / maximum * 100}%" title="${shortDate(week.weekStart)} ${label} ${week[key]} 次"></span>`).join('')}</div>
          <time class="${index % 2 && index !== weeks.length - 1 ? 'demo-axis-extra' : ''}" datetime="${week.weekStart}">${shortDate(week.weekStart)}</time>
        </div>`).join('')}</div>
    </div>
    <details class="demo-disclosure">
      <summary>查看趋势数据表</summary>
      <table class="demo-data-table"><thead><tr><th scope="col">周起始日</th>${series.map(([, label]) => `<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${weeks.map(week => `<tr><td>${shortDate(week.weekStart)}</td>${series.map(([key]) => `<td>${week[key]}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </details>
    <p class="demo-caption">有投递日期时取投递日，否则取建档日。面试和 Offer 按事件次数统计。</p>
  </section>`;
}

function renderFunnel(stats) {
  return `<section class="demo-panel demo-funnel-panel" aria-labelledby="demo-funnel-heading">
    <h3 id="demo-funnel-heading">投递漏斗</h3>
    <ol class="demo-funnel">${stats.funnel.map(({label, count}) => `
      <li><div><span>${label}</span><strong>${count}<span> / ${stats.total}</span></strong></div>
      <div class="demo-meter" aria-hidden="true"><span style="--value:${rate(count, stats.total)}%"></span></div></li>`).join('')}</ol>
    <p class="demo-caption">曾到达本阶段或之后阶段的记录，占当前全部筛选结果的比例。</p>
  </section>`;
}

function renderChannels(rows) {
  return `<section class="demo-panel" aria-labelledby="demo-channels-heading">
    <h3 id="demo-channels-heading">渠道转化</h3>
    <div class="demo-scroll">
      <table class="demo-data-table demo-channel-table">
        <thead><tr><th scope="col">渠道</th><th scope="col">回复率</th><th scope="col">面试率</th><th scope="col">Offer 率</th></tr></thead>
        <tbody>${rows.map(row => `
          <tr><th scope="row">${escape(row.source)}<small>${row.total} 条 ${smallSample(row.total)}</small></th>
          ${[row.replied, row.interviewed, row.offered].map(count =>
            `<td>${percentage(count, row.total)}<small>${count} / ${row.total}</small></td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="demo-caption">测评、面试、Offer 和未通过均计为收到回复。分母为该渠道当前筛选记录数。</p>
  </section>`;
}

function renderDwell(rows) {
  const maximum = Math.max(1, ...rows.map(row => row.medianDays));
  return `<section class="demo-panel" aria-labelledby="demo-dwell-heading">
    <h3 id="demo-dwell-heading">阶段中位停留</h3>
    <ul class="demo-dwell">${rows.map(row => `
      <li><span>${row.label}</span><div class="demo-meter" aria-hidden="true"><span style="--value:${row.medianDays / maximum * 100}%"></span></div>
      <strong>${row.medianDays} 天</strong><span class="demo-dwell-sample">${row.sampleSize} 段 ${smallSample(row.sampleSize)}</span></li>`).join('')}</ul>
    <p class="demo-caption">统计相邻状态的间隔。仍在当前阶段的记录，计至演示基准日。</p>
  </section>`;
}

function renderNext(records, reference) {
  const upcoming = records.filter(record => record.next).sort((a, b) => a.next.at.localeCompare(b.next.at));
  const overdue = upcoming.filter(record => record.next.at < reference).length;
  const preview = upcoming.slice(0, 5);
  const summary = `${upcoming.length} 项计划，${overdue} 项已逾期`;
  return `<section class="demo-panel demo-next" aria-labelledby="demo-next-heading">
    <div class="demo-panel-heading"><h3 id="demo-next-heading">下一步安排</h3>
    <p>${summary}${upcoming.length > preview.length ? `，显示最早的 ${preview.length} 项` : ''}</p></div>
    ${preview.length ? `<ul class="demo-next-list">${preview.map(record => `
      <li><time datetime="${record.next.at.slice(0, 10)}">${shortDate(record.next.at)}</time>
      ${recordButton(record)}<span>${escape(record.next.title)}</span></li>`).join('')}</ul>` :
    '<p class="demo-caption">当前筛选没有安排。</p>'}
  </section>`;
}

export function renderStatistics(records, reference, {interactive = true} = {}) {
  const stats = computeStats(records, reference);
  const metrics = [
    ['追踪岗位', stats.total, '当前筛选'],
    ['进行中的投递', stats.active, '已投递、测评或面试'],
    ['曾进入面试', stats.interviewed, '含后续取得 Offer 的记录'],
    ['当前 Offer', stats.offered, '当前状态为 Offer'],
  ];
  return `<dl class="demo-metrics">${metrics.map(([label, value, note]) =>
    `<div><dt>${label}</dt><dd><strong>${value}</strong><span>${note}</span></dd></div>`).join('')}</dl>
    ${records.length ? `<div class="demo-stats-grid">
      ${renderFunnel(stats)}${renderTrend(stats.weeks)}${renderChannels(stats.channels)}${renderDwell(stats.dwell)}
    </div>${interactive ? renderNext(records, reference) : ''}` : renderEmpty()}`;
}

export function renderBoard(records) {
  if (!records.length) return renderEmpty();
  return `<p class="demo-caption demo-view-tip">横向滑动查看其他状态。打开一条记录即可调整它的状态。</p>
    <div class="demo-scroll demo-board-scroll" tabindex="0" role="region" aria-label="按状态排列的投递看板">
      <div class="demo-board">${STAGES.map(status => {
        const rows = records.filter(record => record.status === status);
        return `<section class="demo-board-column">
          <h3>${statusLabel(status)} <span aria-label="${rows.length} 条">${rows.length}</span></h3>
          ${rows.length ? `<ul>${rows.map(record => `<li>${recordButton(record)}
            <p>${escape(record.city)}，${escape(record.source)}</p>
            <p>${record.next ? `下一步 ${shortDate(record.next.at)}` : '暂无下一步'} </p></li>`).join('')}</ul>` :
          '<p>暂无记录</p>'}
        </section>`;
      }).join('')}</div>
    </div>`;
}

export function renderTable(records, page) {
  if (!records.length) return renderEmpty();
  const start = page * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, records.length);
  return `<div class="demo-scroll demo-app-table" tabindex="0" role="region" aria-label="投递记录表">
    <table class="demo-data-table"><thead><tr>${['公司和岗位', '状态', '城市', '渠道', '投递日期', '下一步', '优先级'].map(label =>
      `<th scope="col">${label}</th>`).join('')}</tr></thead>
    <tbody>${records.slice(start, end).map(record => `<tr>
      <th scope="row">${recordButton(record)}</th>
      <td>${statusLabel(record.status)}</td><td>${escape(record.city)}</td><td>${escape(record.source)}</td>
      <td>${record.appliedAt ? shortDate(record.appliedAt) : '尚未投递'}</td>
      <td>${record.next ? `${shortDate(record.next.at)}<small>${escape(record.next.title)}</small>` : '—'}</td>
      <td>${escape(record.priority)}</td>
    </tr>`).join('')}</tbody></table>
  </div><div class="demo-pagination"><p aria-live="polite">第 ${start + 1} 至 ${end} 条，共 ${records.length} 条</p>
    <div class="demo-actions">
      <button class="demo-button" type="button" data-action="previous-page" ${page === 0 ? 'disabled' : ''}>上一页</button>
      <button class="demo-button" type="button" data-action="next-page" ${end === records.length ? 'disabled' : ''}>下一页</button>
    </div>
  </div>`;
}

function eventsByDate(records) {
  const days = new Map();
  for (const record of records) {
    const events = record.events.flatMap((event, index) => {
      const key = `event-${index}`;
      if (event.type === 'interview') return [{at: event.at, title: '面试', key}];
      if (event.type === 'status_changed' && ['assessment', 'offer'].includes(event.status)) {
        return [{at: event.at, title: LABELS[event.status], key}];
      }
      return [];
    });
    if (record.appliedAt) events.push({at: record.appliedAt, title: '投递', key: 'applied'});
    if (record.next) events.push({...record.next, key: 'next'});
    for (const {at, title, key} of events) {
      const day = at.slice(0, 10);
      if (!days.has(day)) days.set(day, []);
      days.get(day).push({record, title, key});
    }
  }
  return days;
}

function calendarEvents(items) {
  return items.map(({record, title, key}) => `
    <button class="demo-calendar-event" type="button" ${recordAttributes(record)} data-record-event="${key}">
      <span>${escape(title)}</span><strong>${escape(record.company)}</strong>
    </button>`).join('');
}

export function renderCalendar(records, reference, monthOffset) {
  const anchor = new Date(reference);
  const month = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + monthOffset, 1));
  const monthKey = month.toISOString().slice(0, 7);
  const name = `${month.getUTCFullYear()} 年 ${month.getUTCMonth() + 1} 月`;
  const first = month.getTime() - ((month.getUTCDay() + 6) % 7) * DAY;
  const days = eventsByDate(records);
  const datesInMonth = [...days.keys()].filter(date => date.startsWith(monthKey)).sort();
  return `<div class="demo-calendar-header">
    <h3 aria-live="polite">${name}</h3>
    <div class="demo-actions">
      <button class="demo-button" type="button" data-action="previous-month">上月</button>
      <button class="demo-button" type="button" data-action="current-month" ${monthOffset === 0 ? 'disabled' : ''}>基准月</button>
      <button class="demo-button" type="button" data-action="next-month">下月</button>
    </div></div>
    ${!records.length ? renderEmpty() : `${!datesInMonth.length ? '<p class="demo-caption">这个月暂无符合筛选的日程。</p>' : ''}
    <table class="demo-calendar" aria-label="${name}投递日历">
      <thead><tr>${['一', '二', '三', '四', '五', '六', '日'].map(day => `<th scope="col">周${day}</th>`).join('')}</tr></thead>
      <tbody>${Array.from({length: 6}, (_, week) => `<tr>${Array.from({length: 7}, (_, day) => {
        const iso = new Date(first + (week * 7 + day) * DAY).toISOString().slice(0, 10);
        if (!iso.startsWith(monthKey)) return '<td class="demo-calendar-outside"></td>';
        const today = iso === reference.slice(0, 10);
        return `<td><time datetime="${iso}" ${today ? 'aria-current="date"' : ''}>${Number(iso.slice(-2))}</time>
          ${calendarEvents(days.get(iso) ?? [])}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
    </table>
    <ul class="demo-agenda" aria-label="${name}投递日程">
      ${datesInMonth.map(date => `<li><time datetime="${date}">${shortDate(date)}</time><div>${calendarEvents(days.get(date))}</div></li>`).join('')}
    </ul>`}`;
}

export function renderDetail(record) {
  const timeline = [...record.events].reverse().sort((a, b) => b.at.localeCompare(a.at));
  const facts = [
    ['来源', record.source], ['演示薪资', record.salary], ['优先级', record.priority],
    ['投递日期', record.appliedAt?.slice(0, 10) ?? '尚未投递'],
  ];
  return `<h2 id="application-detail-title">${escape(record.company)}</h2>
    <p class="demo-detail-role">${escape(record.role)}，${escape(record.city)} ${statusLabel(record.status)}</p>
    <dl class="demo-detail-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    <form id="demo-edit-form" class="demo-detail-edit">
      <label for="demo-edit-status">更新演示状态</label>
      <div class="demo-actions">
        <select id="demo-edit-status" name="status">${STAGES.map(status =>
          `<option value="${status}" ${status === record.status ? 'selected' : ''}>${LABELS[status]}</option>`).join('')}</select>
        <button class="button" id="demo-apply-status" type="submit" disabled>应用状态</button>
      </div>
    </form>
    <section><h3>关联简历与岗位</h3><p class="demo-detail-resume">${escape(record.resume)}</p><p>${escape(record.description)}</p></section>
    <section><h3>下一步计划</h3><p>${record.next ? `<time datetime="${record.next.at.slice(0, 10)}">${record.next.at.slice(0, 10)}</time> ${escape(record.next.title)}` : '暂无安排。'}</p></section>
    <section><h3>沟通备注</h3><p>${escape(record.note)}</p></section>
    <section><h3>进展时间线</h3><ol class="demo-timeline">${timeline.map(event =>
      `<li><time datetime="${event.at.slice(0, 10)}">${event.at.slice(0, 10)}</time>
      <strong>${event.type === 'created' ? '建立记录' : event.type === 'interview' ? '完成面试' : LABELS[event.status]}</strong>
      <p>${escape(event.note)}</p></li>`).join('')}</ol></section>`;
}
