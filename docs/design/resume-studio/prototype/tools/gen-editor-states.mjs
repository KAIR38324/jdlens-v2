/* 一次性工具：按配置生成编辑器状态页 e01–e16 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const EDITOR = join(HERE, '..', 'editor');

const STATES = {
  'e01-default': { title: '默认三栏 · 展开', state: {} },
  'e02-left-collapsed': { title: '左栏折叠', state: { leftCollapsed: true, zoom: 88 } },
  'e03-card-collapsed': { title: '编辑卡片折叠', state: { collapsedCards: ['projects', 'skills'], zoom: 86 } },
  'e04-hidden-restore': { title: '隐藏与恢复', state: { hidden: ['awards'], collapsedCards: ['awards'], zoom: 86 } },
  'e05-dragging': { title: '拖拽排序中', state: { drag: { index: 2, overIndex: 4 } } },
  'e06-keyboard-reorder': { title: '键盘与菜单排序', state: { reorderMenu: { index: 2 }, activeSection: 'projects' } },
  'e07-issue-locate': { title: '版式问题定位', state: { issue: 'long-link', flashCard: 'basics', pins: [{ page: 1, top: 10, n: '1' }] } },
  'e08-saving': { title: '保存中', state: { save: 'saving' } },
  'e09-saved': { title: '已保存', state: { save: 'saved', toast: '已保存到本地（14:32）' } },
  'e10-save-failed': { title: '保存失败可重试', state: { save: 'error' } },
  'e11-preview-failed': { title: '预览失败但编辑不中断', state: { preview: 'error', save: 'saved' } },
  'e12-preview-controls': {
    title: '预览控件与两页连续', state: {
      pages: 2, data: 'long', overflow: true, zoom: 58, fit: 'area',
      pins: [{ page: 2, top: 86, n: '!', blocking: true }]
    }
  },
  'e13-tablet-tabs': { title: '平板 · 编辑标签', state: { viewport: 'tablet', mode: 'edit' } },
  'e14-tablet-drawer': { title: '平板 · 结构抽屉', state: { viewport: 'tablet', mode: 'preview', drawer: true, pages: 1 } },
  'e15-mobile-edit': { title: '手机 · 内容编辑', state: { viewport: 'mobile', mode: 'edit' } },
  'e16-mobile-preview': { title: '手机 · 快速预览', state: { viewport: 'mobile', mode: 'preview' } },
};

const tpl = (title, state) => `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · JDLens 编辑器原型</title>
<link rel="stylesheet" href="../assets/tokens.css">
<link rel="stylesheet" href="editor.css">
</head>
<body>
<script>window.JD_STATE = ${JSON.stringify(state, null, 2)};</script>
<script src="chrome.js"></script>
</body>
</html>
`;

for (const [name, cfg] of Object.entries(STATES)) {
  writeFileSync(join(EDITOR, name + '.html'), tpl(cfg.title, cfg.state));
  console.log('written', name);
}
