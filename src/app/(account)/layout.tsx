import { AppShell } from "@/components/layout/app-shell";
import { requireActor } from "@/lib/auth/guard";

export default async function AccountLayout({ children }: LayoutProps<"/">) {
  const actor = await requireActor();

  return <AppShell user={actor}>{children}</AppShell>;
}
