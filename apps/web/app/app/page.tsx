import { EmptyState } from "./_components/EmptyState";

export default function OverviewPage() {
  return (
    <EmptyState
      eyebrow="Overview"
      title="总览"
      description="编辑台首页：母版完成度、进行中的投递、待准备的面试，一屏收束。功能随 M1 交付，现有数据始终留在本设备。"
      action={{ href: "/app/resumes", label: "从母版简历开始" }}
    />
  );
}
