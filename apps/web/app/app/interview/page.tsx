import type { Metadata } from "next";
import { Suspense } from "react";
import { InterviewClient } from "./_components/InterviewClient";

export const metadata: Metadata = {
  title: "面试准备",
};

export default function InterviewPage() {
  // useSearchParams（上下文与标签恢复）requires a Suspense boundary under Next 16.
  return (
    <Suspense>
      <InterviewClient />
    </Suspense>
  );
}
