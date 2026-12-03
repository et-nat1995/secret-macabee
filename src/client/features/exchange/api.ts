import type { Exchange, Manage, Reveal } from "../../../domain/exchange";

const path = (id: string) => "/api/exchanges/" + encodeURIComponent(id);
const bearer = (token: string): HeadersInit => ({
  Authorization: "Bearer " + token,
});
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body)
    throw new Error(
      body?.error?.message ?? "Something went wrong. Please try again.",
    );
  return body as T;
}
function post(payload: object, token?: string): RequestInit {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? bearer(token) : {}),
    },
    body: JSON.stringify(payload),
  };
}
export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

type CreateInput = { title: string; budget?: string; date?: string };
type JoinInput = { name: string; wishlist?: string };

export const exchangeApi = {
  create: (input: CreateInput) =>
    api<{ exchange: Exchange; hostToken: string }>("/api/exchanges", post(input)),
  get: (id: string) => api<{ exchange: Exchange }>(path(id)),
  join: (id: string, input: JoinInput) =>
    api<{ participantToken: string }>(path(id) + "/participants", post(input)),
  manage: (id: string, token: string) =>
    api<Manage>(path(id) + "/manage", { headers: bearer(token) }),
  draw: (id: string, token: string) =>
    api<{ exchange: Exchange }>(path(id) + "/draw", post({}, token)),
  reveal: (id: string, token: string) =>
    api<Reveal>(path(id) + "/reveal", { headers: bearer(token) }),
};
