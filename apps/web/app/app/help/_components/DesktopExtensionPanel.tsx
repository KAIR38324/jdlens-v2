'use client';
import { useEffect, useRef, useState } from 'react';
import { isDesktopMode } from '../../_lib/desktop-bridge';

export function DesktopExtensionPanel() {
  const [desktop, setDesktop] = useState(false), [paired, setPaired] = useState(0), [code, setCode] = useState(''), [until, setUntil] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const revision = useRef(0);
  useEffect(() => { setDesktop(isDesktopMode()); }, []);
  async function action(action: 'status' | 'pair' | 'revoke') {
    if (action !== 'status') revision.current++;
    const current = revision.current;
    const response = await fetch('/desktop-extension/manage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }), cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Error('无法连接桌面接收通道，请重启新版 JDLens 后重试。');
    const data = await response.json() as { paired?: number; code?: string; expiresAt?: string; pairingActive?: boolean; needsReset?: boolean };
    if (current !== revision.current) return;
    if (typeof data.paired !== 'number') throw Error('当前桌面版本不支持此功能，请升级后重试。');
    setPaired(data.paired);
    if (data.needsReset) setMessage('扩展连接配置无法读取。可点击“断开所有扩展”重置连接；简历和 JD 不受影响。');
    if (action === 'pair' && typeof data.code === 'string' && typeof data.expiresAt === 'string') { setCode(data.code); setUntil(data.expiresAt); setMessage('配对码已生成，请复制到浏览器扩展设置。'); }
    if (action === 'revoke') { setCode(''); setMessage('所有扩展连接和未确认草稿已清除。已有 JD 不受影响。'); }
    if (action === 'status' && data.pairingActive === false) setCode('');
  }
  useEffect(() => {
    if (!desktop) return;
    let stopped = false;
    const check = () => { if (!stopped && !document.hidden) void action('status').catch(e => { if (!stopped) setMessage(e instanceof Error ? e.message : '连接不可用'); }); };
    check(); const timer = setInterval(check, 5000);
    return () => { stopped = true; clearInterval(timer); };
  }, [desktop]);
  if (!desktop) return null;
  const run = async (kind: 'pair' | 'revoke') => { setBusy(true); try { await action(kind); } catch (e) { setMessage(e instanceof Error ? e.message : '操作失败，请重试。'); } finally { setBusy(false); } };
  return <section className="mt-8 rounded-xl border border-hairline bg-surface p-5" aria-labelledby="desktop-extension-heading">
    <h2 id="desktop-extension-heading" className="font-display text-lg font-semibold">连接浏览器扩展</h2>
    <p className="mt-2 text-sm text-ink-soft">在 Chrome / Edge 采集职位，预览后发送到本机。配对只允许发送草稿；你在桌面再次确认后才保存到 JD 库。</p>
    <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm"><li>安装扩展，打开扩展的“设置”。<a className="ml-2 underline" href="/guide/index.html#extension">查看逐步安装指南</a></li><li>在这里生成配对码，复制到扩展设置，点击“配对桌面版”。</li><li>保持 JDLens 打开，在招聘页面点击扩展图标，核对内容后发送。</li></ol>
    <p className="mt-3 text-sm">已配对扩展：{paired} 个</p>
    <div className="mt-3 flex flex-wrap gap-3"><button className="jd-btn jd-btn--primary" disabled={busy} onClick={() => void run('pair')}>生成配对码</button><button className="jd-btn jd-btn--secondary" disabled={busy} onClick={() => { if (window.confirm('断开所有浏览器扩展并清除未确认草稿？已保存的 JD 不会删除。')) void run('revoke'); }}>断开所有扩展</button></div>
    {code ? <div className="mt-4"><label className="text-sm" htmlFor="desktop-pair-code">配对码（一次有效，截止 {new Date(until).toLocaleTimeString()}）</label><input ref={input} id="desktop-pair-code" className="mt-1 w-full rounded border border-hairline p-2 font-mono text-sm" readOnly value={code} onFocus={e => e.currentTarget.select()} /><button className="mt-2 text-sm underline" onClick={() => { input.current?.focus(); input.current?.select(); void navigator.clipboard?.writeText(code).catch(() => setMessage('配对码已选中，请按 Ctrl+C 复制。')); }}>复制配对码</button></div> : null}
    <p role="status" className="mt-3 text-sm text-ink-soft">{message}</p>
    <p className="mt-2 text-xs text-ink-soft">未确认草稿 10 分钟后清除；退出桌面也会清除。配对可跨重启保留，不需要域名。配对码请勿发送给他人。</p>
  </section>;
}
