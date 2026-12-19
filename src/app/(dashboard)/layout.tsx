import { AppShell } from "@/components/layout/app-shell";
import { requirePageRole } from "@/lib/auth/guard";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const actor = await requirePageRole(["ADMIN", "OFFICER", "FINANCE"]);

  return <AppShell user={actor}>{children}</AppShell>;
}
