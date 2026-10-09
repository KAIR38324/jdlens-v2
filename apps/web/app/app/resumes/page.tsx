import type { Metadata } from "next";
import { ResumesRoute } from "./_components/ResumesRoute";

export const metadata: Metadata = {
  title: "简历资产库",
};

export default function ResumesPage() {
  return <ResumesRoute />;
}
