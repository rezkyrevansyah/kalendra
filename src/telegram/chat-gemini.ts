import "server-only";

import { declarations, readIntent } from "./chat-intent.ts";

export async function interpretChat(text: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || text.length > 500) return;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "Pilih tepat satu fungsi untuk permintaan pengguna Kalendra berbahasa Indonesia. Gunakan bantuan jika permintaan di luar cakupan. Jangan menebak judul tugas atau nomor issue." }] },
        contents: [{ role: "user", parts: [{ text }] }],
        tools: [{ functionDeclarations: declarations.map(({ parametersJsonSchema, ...definition }) => {
          const { $schema: _schema, ...parameters } = parametersJsonSchema;
          void _schema;
          return { ...definition, parametersJsonSchema: parameters };
        }) }],
        toolConfig: { functionCallingConfig: { mode: "ANY" } },
      }),
    });
    if (!response.ok) {
      console.warn("Gemini Kalendra HTTP " + response.status);
      return;
    }
    const result = await response.json() as { candidates?: { content?: { parts?: { functionCall?: { name?: unknown; args?: unknown } }[] } }[] };
    const calls = result.candidates?.[0]?.content?.parts?.flatMap((part) => part.functionCall ? [part.functionCall] : []);
    if (calls?.length === 1) return readIntent(calls[0].name, calls[0].args);
  } catch (error) {
    console.warn(error instanceof Error && error.name === "TimeoutError"
      ? "Gemini Kalendra melampaui batas waktu."
      : "Gemini Kalendra tidak dapat dihubungi.");
  }
}
