import type { Metadata } from "next";
import { BackupPanel } from "./_components/BackupPanel";

export const metadata: Metadata = {
  title: "本地数据与备份 — JDLens",
};

export default function DataPage() {
  return <BackupPanel />;
}
