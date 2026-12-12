import { AppShell } from "@/components/layout/app-shell";
import { requirePageRole } from "@/lib/auth/guard";

export default async function DriverLayout({ children }: LayoutProps<"/">) {
  const actor = await requirePageRole(["DRIVER"]);

  return <AppShell user={actor}>{children}</AppShell>;
}
