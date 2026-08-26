import { EmptyState } from "../_components/EmptyState";

export default function SettingsPage() {
  return (
    <EmptyState
      eyebrow="AI Settings"
      title="AI 状态与设置"
      description="配置你自己的 API Key（BYO Key），查看 AI 连接状态；密钥仅存本机密钥库，可随时删除，不会进入备份文件。"
      action={{ href: "/docs#byo-key", label: "了解 BYO Key 配置" }}
    />
  );
}
