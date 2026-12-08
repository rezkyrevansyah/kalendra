import "server-only";

export function appOrigin() {
  const configured = process.env.APP_BASE_URL || (process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL);
  return new URL(configured || "http://localhost:3000").origin;
}
