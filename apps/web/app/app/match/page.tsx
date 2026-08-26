import { EmptyState } from "../_components/EmptyState";

export default function MatchPage() {
  return (
    <EmptyState
      eyebrow="Match"
      title="匹配"
      description="母版与 JD 逐条对照：匹配点、缺口与建议修订，AI 候选与用户原文分色分版。匹配前需要先导入至少一份 JD。"
      action={{ href: "/app/jds", label: "先去导入 JD" }}
    />
  );
}
