import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsClient } from "./_components/ApplicationsClient";

export const metadata: Metadata = {
  title: "投递",
};

export default function ApplicationsPage() {
  // useSearchParams（?view= / ?id= / ?fromJd= 恢复）在 Next 16 下需要 Suspense 边界。
  return (
    <Suspense>
      <ApplicationsClient />
    </Suspense>
  );
}
