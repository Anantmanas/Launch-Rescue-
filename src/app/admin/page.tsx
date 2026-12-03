import { redirect } from "next/navigation";
import { getSession } from "@/lib/services/auth";

export default async function AdminRedirectPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login?next=%2Fdashboard%2Fadmin");
  }
  if (user.role !== "admin") {
    redirect("/dashboard");
  }
  redirect("/dashboard/admin");
}
