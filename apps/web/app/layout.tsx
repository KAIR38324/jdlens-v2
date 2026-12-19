import type { Metadata } from "next";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = {
  title: {
    default: "JDLens — 本地优先的 AI 求职工作台",
    template: "%s — JDLens",
  },
  description:
    "从一份母版简历出发，为每个 JD 生成有据可依的定制简历，追踪投递与面试。本地优先、BYO Key、开源可自托管。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <a href="#main" className="jd-skip-link">
          跳到主内容
        </a>
        {children}
      </body>
    </html>
  );
}
