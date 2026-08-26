import { EmptyState } from "../_components/EmptyState";

export default function DataPage() {
  return (
    <EmptyState
      eyebrow="Local Data"
      title="本地数据与备份"
      description="导出 / 导入本地备份，或彻底清除本设备上的全部数据；API Key 永不进入备份文件。功能随 M1 交付。"
      action={{ href: "/docs#backup", label: "了解备份与迁移" }}
    />
  );
}
