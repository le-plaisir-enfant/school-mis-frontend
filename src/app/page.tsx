import { redirect } from "next/navigation";

export const instant = false;

// The public website will live here later; for now the root opens the MIS.
export default function Home() {
  redirect("/dashboard");
}
