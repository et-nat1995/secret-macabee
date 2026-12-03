export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

const bodyLimit = 16_384;

export function json(payload: unknown, status = 200) {
  return Response.json(payload, { status, headers });
}

export function fail(status: number, message: string) {
  return json({ error: { message } }, status);
}

export class InputError extends Error {}

export async function payload(request: Request): Promise<Record<string, unknown>> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  )
    throw new InputError("Send a JSON request.");
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("Send a JSON request.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > bodyLimit) throw new InputError("This request is too large.");
      body += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(body + decoder.decode());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new InputError("Send a JSON object.");
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError("Send valid JSON.");
  } finally {
    if (bytes > bodyLimit) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
