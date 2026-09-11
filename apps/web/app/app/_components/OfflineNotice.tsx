import type { ReactNode } from "react";

/**
 * 可复用的离线/网络不可用提示区（F14）。
 *
 * 放在依赖网络的功能区顶部，文案遵循「发生了什么 / 数据是否安全 /
 * 下一步」三句式。role="status" 使提示出现时对屏幕阅读器可感知；
 * 样式复用 jd-alert 警示条（warning 色调，不渲染为危险错误）。
 */
export function OfflineNotice({
  title = "当前离线",
  description,
  children,
}: {
  title?: string;
  description: string;
  /** 下一步行动（如「改为粘贴正文」按钮）。 */
  children?: ReactNode;
}) {
  return (
    <div className="jd-alert" data-tone="warning" role="status">
      <span className="jd-alert__label">{title}</span>
      <p className="text-sm">{description}</p>
      {children}
    </div>
  );
}
