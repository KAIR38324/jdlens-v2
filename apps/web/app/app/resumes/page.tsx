import { EmptyState } from "../_components/EmptyState";

export default function ResumesPage() {
  return (
    <EmptyState
      eyebrow="Resumes"
      title="简历"
      description="唯一可信的母版简历与它的各份定制版本，所有修订都有出处。功能随 M1 交付，可先在文档中了解建立流程。"
      action={{ href: "/docs#quick-start", label: "查看快速开始" }}
    />
  );
}
