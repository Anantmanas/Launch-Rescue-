import { redirect } from "next/navigation";
import { getSession } from "@/lib/services/auth";

export default async function AdminLoginRedirectPage() {
  const user = await getSession();
  if (user?.role === "admin") {
    redirect("/dashboard/admin");
  }
  if (user) {
    redirect("/dashboard");
  }
  redirect("/login?next=%2Fdashboard%2Fadmin");
}
