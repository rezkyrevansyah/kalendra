export const taskLabels = {
  belum_mulai: "Belum mulai", dikerjakan: "Dikerjakan", kendala: "Ada kendala", selesai: "Selesai",
} as const;

export type TaskStatus = keyof typeof taskLabels;

export function canUpdateTask(role: string, userId: string, assigneeId: string) {
  return role === "admin" || userId === assigneeId;
}

export function isOverdue(dueDate: string, status: TaskStatus, today: string) {
  return dueDate < today && status !== "selesai";
}
