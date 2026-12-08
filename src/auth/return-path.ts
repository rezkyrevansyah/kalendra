export function returnPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/unit/") || value.includes("\\")) return undefined;
  const base = "https://kalendra.invalid";
  const url = new URL(value, base);
  if (url.origin === base && url.pathname.startsWith("/unit/")) return url.pathname + url.search;
}
