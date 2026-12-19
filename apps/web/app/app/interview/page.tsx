import type { Metadata } from "next";
import { InterviewClient } from "./_components/InterviewClient";

export const metadata: Metadata = {
  title: "面试准备",
};

export default function InterviewPage() {
  return <InterviewClient />;
}
