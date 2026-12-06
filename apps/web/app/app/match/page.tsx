import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchHomeClient } from "./_components/MatchHomeClient";

export const metadata: Metadata = {
  title: "匹配",
};

export default function MatchPage() {
  return <Suspense><MatchHomeClient /></Suspense>;
}
