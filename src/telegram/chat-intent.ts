import { z } from "zod";

export const period = z.enum(["hari-ini", "besok", "minggu-ini"]);
export const issueKey = z.string().regex(/^[A-Z][A-Z0-9]{0,15}-[1-9]\d{0,14}$/);
export const backlog = z.object({
  high: z.boolean().default(false),
  unassigned: z.boolean().default(false),
  bugs: z.boolean().default(false),
}).strict();
export type BacklogFilter = z.infer<typeof backlog>;

const intents = {
  agenda: z.object({ period: period.optional() }).strict(),
  backlog: backlog,
  jira: z.object({ key: issueKey }).strict(),
  bantuan: z.object({}).strict(),
};

export function readIntent(name: unknown, args: unknown) {
  switch (name) {
    case "agenda": { const data = intents.agenda.safeParse(args); if (data.success) return { name, ...data.data } as const; break; }
    case "backlog": { const data = intents.backlog.safeParse(args); if (data.success) return { name, filter: data.data } as const; break; }
    case "jira": { const data = intents.jira.safeParse(args); if (data.success) return { name, ...data.data } as const; break; }
    case "bantuan": if (intents.bantuan.safeParse(args).success) return { name } as const; break;
  }
}

export type ChatIntent = NonNullable<ReturnType<typeof readIntent>>;

export const commands = [
  { command: "start", description: "Buka menu Kalendra" },
  { command: "agenda", description: "Lihat agenda DDIT" },
  { command: "backlog", description: "Lihat backlog Jira DDIT" },
  { command: "jira", description: "Buka issue Jira, misalnya /jira KUJ-1" },
  { command: "bantuan", description: "Lihat bantuan" },
] as const;

export function parseCommand(text: string) {
  const match = /^\/([a-z]+)(?:@\w+)?(?:\s+(.*))?$/i.exec(text.trim());
  if (!match) return;
  const command = match[1].toLowerCase();
  const argument = match[2]?.trim();
  if (command === "start") return { name: "start" } as const;
  if (command === "agenda") return readIntent(command, { period: argument?.toLowerCase().replace(/\s+/g, "-") });
  if (command === "jira") return readIntent(command, { key: argument?.toUpperCase() }) ?? { name: "jira-help" } as const;
  return ["backlog", "bantuan"].includes(command) ? readIntent(command, {}) : undefined;
}

export const declarations = Object.entries(intents).map(([name, schema]) => ({
  name,
  description: {
    agenda: "Tampilkan agenda untuk periode hari-ini, besok, atau minggu-ini.",
    backlog: "Baca backlog Jira. Terapkan kombinasi filter yang disebutkan. bugs untuk tipe Bug.",
    jira: "Buka detail issue berdasarkan kunci yang disebutkan, misalnya KUJ-1.",
    bantuan: "Tampilkan bantuan maupun panduan singkat untuk permintaan ambigu atau di luar cakupan.",
  }[name],
  parametersJsonSchema: z.toJSONSchema(schema, { target: "draft-07", unrepresentable: "any", io: "input" }),
}));
