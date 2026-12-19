import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/guard";

export default async function HomePage() {
  const actor = await getCurrentActor();

  if (!actor) {
    redirect("/login");
  }

  redirect(actor.role === "FINANCE" ? "/paiements" : "/dashboard");
}
