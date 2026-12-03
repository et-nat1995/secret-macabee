function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hash(token: string) {
  return hex(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
  );
}

export async function credentials(request: Request) {
  const raw = request.headers.get("authorization");
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(raw ?? "")?.[1];
  return token ? hash(token) : null;
}
