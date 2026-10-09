"use client";

import { useRouter } from "next/navigation";
import { ResumesClient } from "./ResumesClient";

export function ResumesRoute() {
  const { bfcacheId } = useRouter();
  return <ResumesClient navigationKey={bfcacheId} />;
}
