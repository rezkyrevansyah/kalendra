import { redirect } from "next/navigation";
import { workspace } from "@/auth/server";
import { agendaPath } from "@/agenda/data";

export default async function AgendaEntry() {
  const { unit } = await workspace();
  redirect(agendaPath(unit.slug));
}
