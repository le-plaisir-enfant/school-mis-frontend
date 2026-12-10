import { Suspense } from "react";
import { Shell } from "@/components/shell";

export const instant = false;

export default function MisLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
