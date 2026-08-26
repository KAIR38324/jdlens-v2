import { EmptyState } from "../_components/EmptyState";

export default function JdsPage() {
  return (
    <EmptyState
      eyebrow="Job Descriptions"
      title="JD"
      description="导入职位描述，系统分析岗位要求与关键词，结论逐条标注依据。功能随 M1 交付，可先在文档中了解分析流程。"
      action={{ href: "/docs#quick-start", label: "查看快速开始" }}
    />
  );
}
