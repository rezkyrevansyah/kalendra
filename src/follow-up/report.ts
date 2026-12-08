import "server-only";

import { listAgendas } from "@/agenda/data";
import { followUpTotals, resultsList } from "./data";

export async function periodReport(unitId: string, period: { start: string; end: string }) {
  const [agendas, missing, followUps] = await Promise.all([
    listAgendas(unitId, { ...period, q: "" }),
    resultsList(unitId, { ...period, missing: true }),
    followUpTotals(unitId, period),
  ]);
  const groups = { terjadwal: 0, terlaksana: 0, batal: 0 };
  for (const { agenda } of agendas) groups[agenda.status]++;
  return { total: agendas.length, groups, missing, recorded: groups.terlaksana - missing.length, followUps };
}
