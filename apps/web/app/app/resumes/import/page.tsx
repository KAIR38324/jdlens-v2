import type { Metadata } from "next";
import { ImportClient } from "./_components/ImportClient";

export const metadata: Metadata = {
  title: "导入简历 - PDF/DOCX 导入校对",
};

export default function ImportResumePage() {
  return <ImportClient />;
}
