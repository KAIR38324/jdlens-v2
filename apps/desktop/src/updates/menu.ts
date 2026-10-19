import type { UpdateView } from './controller.js';
export function updateMenu(view: UpdateView, actions: { check(): void; cancel(): void }) {
    const busy = view.status === 'checking' || view.status === 'downloading';
    return [
        { label: view.message + (view.status === 'downloading' ? `（${view.percent}%）` : ''), enabled: false },
        { label: '检查更新…', enabled: !busy, click: actions.check },
        { label: '取消下载或检查', enabled: busy, visible: busy, click: actions.cancel },
    ];
}
