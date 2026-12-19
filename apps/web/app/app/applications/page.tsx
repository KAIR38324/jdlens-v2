import type { Metadata } from "next";
import { ApplicationsClient } from "./_components/ApplicationsClient";

export const metadata: Metadata = {
  title: "投递",
};

export default function ApplicationsPage() {
  return <ApplicationsClient />;
}
