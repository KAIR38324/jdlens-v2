import type { Metadata } from "next";
import { AssemblyClient } from "./_components/AssemblyClient";

export const metadata: Metadata = { title: "组装自定义简历" };
export default async function AssemblyPage({ searchParams }: { searchParams: Promise<{ task?: string; source?: string }> }) {
  const params = await searchParams;
  return <AssemblyClient taskId={params.task} sourceId={params.source} />;
}
