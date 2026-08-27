import type { Metadata } from "next";
import { ResumesClient } from "./_components/ResumesClient";

export const metadata: Metadata = {
  title: "简历资产库",
};

export default function ResumesPage() {
  return <ResumesClient />;
}
