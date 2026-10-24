import { expect, test, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { seedAiProvider } from './helpers';
import { validateSchema } from '@jdlens/contract-client';

const raw = '# 林示例 😀\r\n\r\n## 教育\r\n| 学校 | 专业 |\r\n|---|---|\r\n| 示例大学 | 软件 |\r\n\r\n## 技能\r\n- Python\r\n\r\n<img src="https://example.invalid/md-no-fetch">';
async function choose(page: Page, text = raw) {
  await page.locator('input[type="file"]').setInputFiles({ name: '完整母版.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await page.getByRole('button', { name: '开始解析' }).click();
}
async function state(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open('jdlens-business-v2'); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { return await new Promise<{ count: number; rows: { status: string; payload: { task: { parseResult: { mediaType: string; blocks: { text: string }[] } } } }[] }>((resolve, reject) => {
      const tx = db.transaction(['resumes', 'taskStates'], 'readonly');
      const count = tx.objectStore('resumes').count(); const tasks = tx.objectStore('taskStates').getAll();
      tx.oncomplete = () => resolve({ count: count.result, rows: tasks.result.filter((r: { kind: string }) => r.kind === 'importTask') }); tx.onerror = () => reject(tx.error);
    }); } finally { db.close(); }
  });
}

test('whole MD uses one API04 request, no API03/remote-image fetch, and confirms exactly one mother', async ({ page }) => {
  let parseCalls = 0; let aiCalls = 0; let imageCalls = 0;
  page.on('request', req => { if (req.url().includes('/files/resumes:parse')) parseCalls++; if (req.url().includes('/md-no-fetch')) imageCalls++; });
  // Synthetic SSE transport response; model quality/fact gates are tested separately with AiM2Service.
  await page.route('**/api/v2/ai/resumes:structure', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    aiCalls++;
    const body = route.request().postDataJSON() as { input: { blocks: { blockId: string; text: string; styleHints: string[] }[] } };
    expect(body.input.blocks).toHaveLength(1); expect(body.input.blocks[0]!.text).toBe(raw); expect(body.input.blocks[0]!.styleHints).toEqual(['source:markdown']);
    const id = body.input.blocks[0]!.blockId;
    const entry = (title: string) => ({ itemId: randomUUID(), title, subtitle: '', startDate: null, endDate: null, current: false, bullets: [], keywords: [], details: {} });
    const data = { draft: { basics: { fullName: '林示例', summary: '' }, work: [], projects: [], education: [entry('示例大学')], skills: [entry('Python')] }, fieldEvidence: [{ entityType: 'sourceText', entityId: id, itemId: id, fieldPath: '/basics/fullName', quote: '林示例' }], confidence: 0.9, warnings: [], unclassifiedFragments: [] };
    const base = { requestId: route.request().headers()['x-request-id'], capability: 'API-04', timestamp: new Date().toISOString() };
    const events = [{ ...base, eventId: randomUUID(), sequence: 0, type: 'started' }, { ...base, eventId: randomUUID(), sequence: 1, type: 'completed', data, provider: 'custom', model: 'synthetic', promptVersion: '2.0.0-prompt.1+markdown.1' }];
    for (const event of events) expect(validateSchema('API04StreamEvent', event)).toMatchObject({ valid: true });
    await route.fulfill({ status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Contract-Version': '2.0.0', 'X-Request-Id': base.requestId!, 'Access-Control-Allow-Origin': 'http://127.0.0.1:3100', 'Access-Control-Expose-Headers': 'X-Contract-Version, X-Request-Id' }, body: events.map(event => `id: ${event.eventId}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('') });
  });
  await page.goto('/app/resumes/import'); await seedAiProvider(page); await page.reload();
  await choose(page); await expect(page.getByRole('heading', { name: '完善母版' })).toBeVisible();
  await expect(page.getByLabel(/姓名/)).toHaveValue('林示例'); await expect(page.getByLabel(/母版名称/)).toHaveValue('完整母版');
  expect((await state(page)).count).toBe(0);
  await page.getByText('查看原文', { exact: true }).click();
  await expect(page.getByLabel('解析原文', { exact: true })).toContainText('md-no-fetch');
  expect(await page.locator('img[src*="md-no-fetch"]').count()).toBe(0);
  await expect(page.getByText(/暂时无法定位这条信息的原文/)).toHaveCount(0);
  await page.getByRole('button', { name: '确认并创建母版' }).click(); await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/);
  expect((await state(page)).count).toBe(1); expect(aiCalls).toBe(1); expect(parseCalls).toBe(0); expect(imageCalls).toBe(0);
});

test('offline MD manual review survives reload intact and cancellation creates zero mothers', async ({ page, context }) => {
  let parseCalls = 0; let aiCalls = 0;
  page.on('request', req => { if (req.url().includes('/files/resumes:parse')) parseCalls++; if (req.url().includes('/ai/resumes:structure')) aiCalls++; });
  await page.goto('/app/resumes/import'); await expect(page.getByRole('button', { name: '选择文件' })).toBeVisible();
  await context.setOffline(true); await choose(page);
  await expect(page.getByRole('heading', { name: '完善母版' })).toBeVisible();
  await expect.poll(async () => (await state(page)).rows[0]?.payload.task.parseResult.blocks[0]?.text).toBe(raw);
  await context.setOffline(false); await page.reload(); await page.getByRole('button', { name: '继续上次导入' }).click();
  await expect(page.getByRole('heading', { name: '完善母版' })).toBeVisible();
  expect((await state(page)).rows[0]?.payload.task.parseResult.mediaType).toBe('text/markdown');
  await page.getByRole('button', { name: '取消导入' }).click(); await page.getByRole('button', { name: '确认取消导入' }).click();
  await expect(page.getByRole('button', { name: '选择文件' })).toBeVisible();
  expect((await state(page)).count).toBe(0); expect((await state(page)).rows[0]?.status).toBe('cancelled'); expect(parseCalls).toBe(0); expect(aiCalls).toBe(0);
});

test('overlong MD is explicitly rejected before any network parsing or AI', async ({ page }) => {
  let calls = 0; page.on('request', req => { if (/resumes:(parse|structure)/u.test(req.url())) calls++; });
  await page.goto('/app/resumes/import'); await choose(page, '字'.repeat(20001));
  await expect(page.getByRole('alert').getByText(/Markdown 整篇导入最多支持 20000/)).toBeVisible();
  expect(calls).toBe(0); expect((await state(page)).count).toBe(0);
});
