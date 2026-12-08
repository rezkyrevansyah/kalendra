import "server-only";

import { listAgendas } from "@/agenda/data";
import { today } from "@/agenda/dates";
import { listTasks, resultsList } from "./data";
import { isOverdue } from "./status";

export async function periodReport(unitId: string, period: { start: string; end: string }) {
  const [agendas, missing, tasks] = await Promise.all([
    listAgendas(unitId, { ...period, q: "" }),
    resultsList(unitId, { ...period, missing: true }),
    listTasks(unitId, period),
  ]);
  const groups = { terjadwal: 0, terlaksana: 0, batal: 0 };
  for (const { agenda } of agendas) groups[agenda.status]++;
  const day = today();
  return {
    total: agendas.length, groups, missing, recorded: groups.terlaksana - missing.length,
    completed: tasks.filter(({ task }) => task.status === "selesai").length, tasks: tasks.length,
    overdue: tasks.filter(({ task }) => isOverdue(task.dueDate, task.status, day)),
  };
}
