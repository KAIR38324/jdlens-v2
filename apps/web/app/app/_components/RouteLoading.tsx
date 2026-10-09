"use client";

import { usePathname } from "next/navigation";
import { PageSkeleton, pageSkeletonKind } from "./PageSkeleton";

export function RouteLoading({ message }: { message?: string }) {
  const pathname = usePathname();
  return <PageSkeleton kind={pageSkeletonKind(pathname)} message={message} />;
}
