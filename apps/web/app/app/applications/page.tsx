import { EmptyState } from "../_components/EmptyState";

export default function ApplicationsPage() {
  return (
    <EmptyState
      eyebrow="Applications"
      title="投递"
      description="每一次投递的去向、状态与所用简历版本，一一在册。功能随 M1 交付，可先在文档中了解记录方式。"
      action={{ href: "/docs#quick-start", label: "查看使用路径" }}
    />
  );
}
