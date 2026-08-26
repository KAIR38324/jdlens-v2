import { EmptyState } from "../_components/EmptyState";

export default function InterviewPage() {
  return (
    <EmptyState
      eyebrow="Interview"
      title="面试"
      description="围绕真实投递沉淀问答与自我介绍，面试准备有据可依。功能随 M1 交付，先有投递记录，准备才有落点。"
      action={{ href: "/app/applications", label: "查看投递记录" }}
    />
  );
}
