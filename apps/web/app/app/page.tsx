import type { Metadata } from "next";
import { OverviewPanel } from "./_components/OverviewPanel";

export const metadata: Metadata = {
  title: "总览",
};

export default function OverviewPage() {
  return <OverviewPanel />;
}
