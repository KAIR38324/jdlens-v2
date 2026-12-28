import type { Metadata } from "next";
import { SettingsClient } from "./_components/SettingsClient";

export const metadata: Metadata = {
  title: "AI 状态与设置",
};

export default function SettingsPage() {
  return <SettingsClient />;
}
