'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isDesktopMode } from '../_lib/desktop-bridge';
import { WorkIcon } from './WorkIcon';

export function DesktopInboxNotice() {
  const [items, setItems] = useState<{ handoffId: string; title: string }[]>([]);
  useEffect(() => {
    if (!isDesktopMode()) return;
    let stopped = false, running = false;
    const check = async () => {
      if (running || document.hidden) return; running = true;
      try {
        const response = await fetch('/desktop-extension/pending', { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(5000) });
        if (response.ok) {
          const data = await response.json() as { items?: unknown };
          if (!stopped && Array.isArray(data.items)) setItems(data.items.filter((item): item is { handoffId: string; title: string } => !!item && typeof item === 'object' && typeof item.handoffId === 'string' && /^[a-f0-9-]{36}$/u.test(item.handoffId) && typeof item.title === 'string').slice(0, 10));
        }
      } catch { /* Older desktop builds and unavailable receivers leave the workbench usable. */ }
      finally { running = false; }
    };
    void check(); const timer = setInterval(() => void check(), 5000);
    return () => { stopped = true; clearInterval(timer); };
  }, []);
  if (!items.length) return null;
  return (
    <aside className="desk-inbox no-print" aria-label="扩展待确认职位">
      <p role="status"><WorkIcon name="job" />收到扩展职位 · {items.length} 条待确认（10 分钟内有效）</p>
      <ul>
        {items.map(item => (
          <li key={item.handoffId}>
            <Link href={`/app/jds/handoff?transport=desktop&handoffId=${item.handoffId}`}>
              <span>查看：{item.title}</span><WorkIcon name="right" size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
