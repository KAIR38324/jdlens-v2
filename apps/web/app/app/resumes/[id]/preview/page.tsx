import type { Metadata } from "next";
import { PreviewClient } from "./_components/PreviewClient";

export const metadata: Metadata = {
  title: "预览与导出",
};

export default function PreviewResumePage() {
  return <PreviewClient />;
}
