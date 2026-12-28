import type { Metadata } from "next";
import { Suspense } from "react";
import DocsRuntime from "@/components/docs/DocsRuntime";

export const metadata: Metadata = {
  title: "Documentation — SAKURAIN",
  description: "Technical documentation and learning notes.",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <DocsRuntime />
    </Suspense>
  );
}
