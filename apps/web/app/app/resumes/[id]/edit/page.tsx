import type { Metadata } from "next";
import { EditorClient } from "./_components/EditorClient";

export const metadata: Metadata = {
  title: "编辑简历",
};

export default function EditResumePage() {
  return <EditorClient />;
}
