import type { Metadata } from "next";
import { JdsClient } from "./_components/JdsClient";

export const metadata: Metadata = {
  title: "JD 库",
};

export default function JdsPage() {
  return <JdsClient />;
}
