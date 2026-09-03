import type { Metadata } from "next";
import { WizardClient } from "./_components/WizardClient";

export const metadata: Metadata = {
  title: "新建母版 - 七步向导",
};

export default function NewResumePage() {
  return <WizardClient />;
}
