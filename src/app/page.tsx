import { redirect } from "next/navigation";

// The public website will live here later; for now the root opens the MIS.
export default function Home() {
  redirect("/dashboard");
}
