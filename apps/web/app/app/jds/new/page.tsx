import type { Metadata } from "next";
import { Suspense } from "react";
import { JdNewClient } from "./_components/JdNewClient";

export const metadata: Metadata = {
  title: "新建 JD",
};

export default async function NewJdPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab = tab === "url" || tab === "manual" ? tab : "paste";
  return (
    <Suspense>
      <JdNewClient initialTab={initialTab} />
    </Suspense>
  );
}
