import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchWorkspaceClient } from "./_components/MatchWorkspaceClient";

export const metadata: Metadata = {
  title: "匹配工作区",
};

export default function MatchWorkspacePage() {
  return (
    <Suspense>
      <MatchWorkspaceClient />
    </Suspense>
  );
}
