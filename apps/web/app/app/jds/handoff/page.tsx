import type { Metadata } from "next";
import { Suspense } from "react";
import { HandoffClient } from "./_components/HandoffClient";

export const metadata: Metadata = {
  title: "扩展交接",
};

export default async function JdHandoffPage({
  searchParams,
}: {
  searchParams: Promise<{ handoffId?: string; transport?: string }>;
}) {
  const { handoffId, transport } = await searchParams;
  return (
    <Suspense>
      <HandoffClient handoffId={handoffId ?? null} transport={transport === 'desktop' ? 'desktop' : 'web'} />
    </Suspense>
  );
}
