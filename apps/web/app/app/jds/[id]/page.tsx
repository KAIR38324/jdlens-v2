import type { Metadata } from "next";
import { Suspense } from "react";
import { JdDetailClient } from "./_components/JdDetailClient";

export const metadata: Metadata = {
  title: "JD 详情",
};

export default function JdDetailPage() {
  // useSearchParams (tab restore) requires a Suspense boundary under Next 16.
  return (
    <Suspense>
      <JdDetailClient />
    </Suspense>
  );
}
