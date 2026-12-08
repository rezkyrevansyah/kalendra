const formats = {
  pdf: ["PDF", "application/pdf"],
  docx: ["DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xlsx: ["XLSX", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
} as const;

export const maxAttachmentSize = 20 * 1024 * 1024;
export const maxNewAttachments = 10;
export const attachmentAccept = Object.keys(formats).map((extension) => `.${extension}`).join(",");

export function attachmentFormat(name: string) {
  const extension = name.split(".").at(-1)?.toLowerCase() ?? "";
  return name.includes(".") && Object.hasOwn(formats, extension) ? formats[extension as keyof typeof formats] : undefined;
}

export function attachmentDescription(name: string, size: number) {
  const [label] = attachmentFormat(name) ?? ["Berkas"];
  const megabytes = size >= 1024 * 1024;
  const amount = new Intl.NumberFormat("id-ID", { maximumFractionDigits: megabytes ? 1 : 0 }).format(size / (megabytes ? 1024 * 1024 : 1024));
  return `${label} · ${amount} ${megabytes ? "MB" : "KB"}`;
}
