// The public demo only operates on its bundled fictional records.
export const STAGES = ['saved', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn'];
export const LABELS = {
  saved: '已收藏', applied: '已投递', assessment: '笔试／测评', interview: '面试',
  offer: 'Offer', rejected: '未通过', withdrawn: '已撤回',
};

const DAY = 86_400_000;
const ACTIVE_STAGES = ['applied', 'assessment', 'interview'];
const FUNNEL_STAGES = [...ACTIVE_STAGES, 'offer'];
const REPLY_STAGES = ['assessment', 'interview', 'offer', 'rejected'];
const round = value => Math.round(value * 10) / 10;
const normalize = value => value.normalize('NFKC').toLowerCase().trim();
export const rate = (count, total) => total ? round(count / total * 100) : 0;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function weekStart(iso) {
  const date = new Date(iso);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

export function filterRecords(records, {query = '', source = '', status = '', days = 84}, now) {
  const terms = normalize(query).split(/\s+/u).filter(Boolean);
  const cutoff = Date.parse(now) - days * DAY;
  return records.filter(record => {
    if (source && record.source !== source || status && record.status !== status) return false;
    if (days && Date.parse(record.appliedAt ?? record.createdAt) < cutoff) return false;
    const keywords = normalize([record.company, record.role, record.city, ...record.tags].join(' '));
    return terms.every(term => keywords.includes(term));
  });
}

function stageDwell(records, now) {
  const buckets = new Map(STAGES.map(status => [status, []]));
  for (const record of records) {
    const transitions = record.events.filter(event => event.status).sort((a, b) => a.at.localeCompare(b.at));
    for (const [index, event] of transitions.entries()) {
      const next = transitions[index + 1];
      const days = round((Date.parse(next?.at ?? now) - Date.parse(event.at)) / DAY);
      buckets.get(event.status).push({days, ongoing: !next});
    }
  }
  return STAGES.flatMap(status => {
    const samples = buckets.get(status);
    return samples.length ? [{
      status, label: LABELS[status], medianDays: median(samples.map(sample => sample.days)),
      sampleSize: samples.length, ongoing: samples.some(sample => sample.ongoing),
      lowSample: samples.length < 5,
    }] : [];
  });
}

export function computeStats(records, now) {
  const reached = records.map(record => ({
    record, statuses: new Set([record.status, ...record.events.map(event => event.status).filter(Boolean)]),
  }));
  const countReached = (rows, statuses) => rows.filter(row => statuses.some(status => row.statuses.has(status))).length;
  const funnel = FUNNEL_STAGES.map((status, index) => ({
    status, label: LABELS[status], count: countReached(reached, FUNNEL_STAGES.slice(index)),
  }));

  const currentWeek = Date.parse(weekStart(now));
  const weeks = Array.from({length: 12}, (_, index) => ({
    weekStart: new Date(currentWeek - (11 - index) * 7 * DAY).toISOString().slice(0, 10),
    applied: 0, interviews: 0, offers: 0,
  }));
  const byWeek = new Map(weeks.map(week => [week.weekStart, week]));
  const bySource = new Map();
  for (const row of reached) {
    const {record} = row;
    const point = byWeek.get(weekStart(record.appliedAt ?? record.createdAt));
    if (point) point.applied++;
    for (const event of record.events) {
      const week = byWeek.get(weekStart(event.at));
      if (!week) continue;
      if (event.type === 'interview') week.interviews++;
      if (event.type === 'status_changed' && event.status === 'offer') week.offers++;
    }
    if (!bySource.has(record.source)) bySource.set(record.source, []);
    bySource.get(record.source).push(row);
  }

  const channels = Array.from(bySource, ([source, rows]) => {
    const total = rows.length;
    const replied = countReached(rows, REPLY_STAGES);
    const interviewed = countReached(rows, ['interview', 'offer']);
    const offered = countReached(rows, ['offer']);
    return {
      source, total, replied, interviewed, offered, lowSample: total < 5,
      repliedRate: rate(replied, total), interviewRate: rate(interviewed, total), offerRate: rate(offered, total),
    };
  }).sort((a, b) => b.total - a.total || (a.source < b.source ? -1 : 1));

  return {
    total: records.length,
    active: records.filter(record => ACTIVE_STAGES.includes(record.status)).length,
    offered: records.filter(record => record.status === 'offer').length,
    interviewed: countReached(reached, ['interview', 'offer']),
    funnel, weeks, channels, dwell: stageDwell(records, now),
  };
}

export function changeDemoStatus(record, status, now) {
  if (!STAGES.includes(status) || status === record.status) return false;
  record.events.push({type: 'status_changed', status, at: now, note: '在演示中更新状态。'});
  record.status = status;
  if (status === 'applied') record.appliedAt ??= now;
  if (!ACTIVE_STAGES.includes(status)) record.next = null;
  return true;
}
