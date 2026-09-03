"use client";

import { useEffect, useState } from "react";
import { detectStorageCapability, type StorageCapability } from "../_lib/storage";

/**
 * Workbench storage gate (F01-AC05): checks IndexedDB before any workbench
 * UI renders. When storage is unavailable we show the real limitation and
 * concrete remedies — we never fake successful saves.
 */
export function StorageGate({ children }: { children: React.ReactNode }) {
  const [capability, setCapability] = useState<StorageCapability | null>(null);

  const check = () => {
    setCapability(null);
    void detectStorageCapability().then(setCapability);
  };

  useEffect(() => {
    check();
  }, []);

  if (capability === null) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16" aria-busy="true">
        <span className="jd-skeleton h-4 w-32" />
        <span className="jd-skeleton mt-4 h-8 w-64" />
        <span className="jd-skeleton mt-6 h-24 w-full" />
        <p className="mt-6 text-sm text-ink-soft">正在检测本地存储能力…</p>
      </div>
    );
  }

  if (!capability.available) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="jd-eyebrow">本地存储不可用</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
          无法进入工作台
        </h1>
        <div className="jd-alert mt-6" data-tone="danger" role="alert">
          <span className="jd-alert__label">发生了什么</span>
          <p className="mt-1 text-sm leading-relaxed">{capability.reason}</p>
        </div>
        <div className="mt-6 space-y-2 text-sm leading-relaxed text-ink-soft">
          <p>JDLens 采用本地优先架构：简历、JD 与投递数据全部保存在本设备的 IndexedDB 中。存储不可用意味着：</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>现在填写的内容不会被保存，刷新后丢失；</li>
            <li>因此我们暂停进入工作台，而不是给你一个“看似能用”的假界面。</li>
          </ul>
          <p>可以尝试：退出隐身/无痕模式、在浏览器设置中允许本站存储数据、释放磁盘空间，或换用支持 IndexedDB 的浏览器。</p>
        </div>
        <p className="mt-8 flex gap-3">
          <button type="button" className="jd-btn jd-btn--primary" onClick={check}>
            重新检测
          </button>
          <a href="/" className="jd-btn jd-btn--secondary">
            返回首页
          </a>
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
