import {LABELS, changeDemoStatus, filterRecords} from './demo-model.mjs';
import {PAGE_SIZE, renderBoard, renderCalendar, renderDetail, renderStatistics, renderTable} from './demo-views.mjs';

const byId = id => document.getElementById(id);
const controls = byId('demo-controls');
const content = byId('demo-content');
const detail = byId('application-detail');
const detailBody = byId('application-detail-body');
const feedback = byId('demo-feedback');
const tabs = [...controls.querySelectorAll('[role="tab"]')];
const reset = byId('demo-reset');
const filters = {
  query: byId('demo-query'), days: byId('demo-period'),
  source: byId('demo-source'), status: byId('demo-status'),
};

const renderers = {
  statistics: (rows, state) => renderStatistics(rows, state.reference),
  board: renderBoard,
  table: (rows, state) => renderTable(rows, state.page),
  calendar: (rows, state) => renderCalendar(rows, state.reference, state.monthOffset),
};

function initialize({reference, records: seed}) {
  const state = {reference, view: 'statistics', page: 0, monthOffset: 0};
  let records = structuredClone(seed);
  let openRecord;
  let opener;
  const parameterDefaults = {days: '84', source: '', status: ''};

  const activeTab = () => byId('demo-tab-' + state.view);
  const activePanel = () => byId('demo-panel-' + state.view);

  function restoreOptions() {
    const params = new URLSearchParams(location.search);
    const requestedView = params.get('view');
    if (Object.hasOwn(renderers, requestedView)) state.view = requestedView;
    for (const name of Object.keys(parameterDefaults)) {
      const value = params.get(name);
      if ([...filters[name].options].some(option => option.value === value)) filters[name].value = value;
    }
  }

  function reflectOptions() {
    const url = new URL(location.href);
    const options = {view: state.view, ...readFilters()};
    for (const [key, defaultValue] of Object.entries({view: 'statistics', ...parameterDefaults})) {
      const value = String(options[key]);
      if (value !== defaultValue) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(null, '', url);
  }

  function readFilters() {
    return Object.fromEntries(Object.entries(filters).map(([key, field]) =>
      [key, key === 'days' ? Number(field.value) : field.value]));
  }

  function render() {
    const selected = filterRecords(records, readFilters(), reference);
    state.page = Math.min(state.page, Math.max(0, Math.ceil(selected.length / PAGE_SIZE) - 1));
    const sample = selected.length > 0 && selected.length < 5 ? '（小样本）' : '';
    const label = `筛选结果 ${selected.length} / ${seed.length} 条${sample}`;
    if (byId('demo-sample-label').textContent !== label) byId('demo-sample-label').textContent = label;
    for (const tab of tabs) {
      const active = tab.dataset.view === state.view;
      tab.setAttribute('aria-selected', active);
      tab.tabIndex = active ? 0 : -1;
      byId(tab.getAttribute('aria-controls')).hidden = !active;
    }
    const panel = activePanel();
    const scroll = panel.querySelector('.demo-scroll')?.scrollLeft ?? 0;
    panel.innerHTML = renderers[state.view](selected, state);
    const scroller = panel.querySelector('.demo-scroll');
    if (scroller) scroller.scrollLeft = scroll;
    reflectOptions();
  }

  function clearFilters() {
    filters.query.value = '';
    for (const [name, value] of Object.entries(parameterDefaults)) filters[name].value = value;
    state.page = 0;
    render();
  }

  function activate(view) {
    if (state.view === view) return;
    state.view = view;
    state.page = 0;
    render();
  }

  for (const [key, field] of Object.entries(filters)) {
    field.addEventListener(key === 'query' ? 'input' : 'change', () => {
      state.page = 0;
      render();
    });
  }

  for (const tab of tabs) tab.addEventListener('click', () => activate(tab.dataset.view));
  controls.querySelector('[role="tablist"]').addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const targets = {ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1};
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const tab = tabs[(targets[event.key] + tabs.length) % tabs.length];
    activate(tab.dataset.view);
    tab.focus();
  });

  const movements = {
    'previous-page': () => state.page--,
    'next-page': () => state.page++,
    'previous-month': () => state.monthOffset--,
    'next-month': () => state.monthOffset++,
    'current-month': () => { state.monthOffset = 0; },
  };

  content.addEventListener('click', event => {
    const record = event.target.closest('[data-record]');
    if (record) {
      openRecord = records.find(item => item.id === record.dataset.record);
      if (!openRecord) return;
      opener = record;
      detailBody.innerHTML = renderDetail(openRecord);
      detail.scrollTop = 0;
      detail.showModal();
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'clear') {
      clearFilters();
      filters.query.focus();
    } else if (Object.hasOwn(movements, action)) {
      movements[action]();
      render();
      const replacement = activePanel().querySelector(`[data-action="${action}"]:not(:disabled)`);
      (replacement ?? activePanel().querySelector('[data-action]:not(:disabled)') ?? activeTab()).focus();
    }
  });

  detail.addEventListener('change', event => {
    if (event.target.id === 'demo-edit-status') {
      byId('demo-apply-status').disabled = event.target.value === openRecord.status;
    }
  });
  detail.addEventListener('submit', event => {
    if (event.target.id !== 'demo-edit-form') return;
    event.preventDefault();
    if (!changeDemoStatus(openRecord, byId('demo-edit-status').value, reference)) return;
    feedback.textContent = `已将 ${openRecord.company} 的演示状态改为${LABELS[openRecord.status]}。`;
    detail.close();
    render();
  });

  detail.addEventListener('close', () => {
    if (!opener) return;
    if (opener.isConnected) {
      opener.focus({preventScroll: true});
    } else {
      const replacements = [...activePanel().querySelectorAll('[data-record]')];
      const replacement = replacements.find(item => item.offsetParent && item.dataset.record === openRecord.id &&
        item.dataset.recordEvent === opener.dataset.recordEvent);
      (replacement ?? activeTab()).focus();
    }
    opener = undefined;
    openRecord = undefined;
  });

  reset.addEventListener('click', () => {
    records = structuredClone(seed);
    state.view = 'statistics';
    state.monthOffset = 0;
    clearFilters();
    feedback.textContent = '已恢复原始演示数据和筛选。';
  });

  restoreOptions();
  render();
  controls.hidden = false;
}

try {
  const response = await fetch('/demo-data.json');
  if (!response.ok) throw new Error('Demo fixture unavailable');
  initialize(await response.json());
} catch {
  byId('demo-unavailable').hidden = false;
}
