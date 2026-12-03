import type { Exchange, Manage, Reveal } from "../../../domain/exchange";

const path = (id: string) => "/api/exchanges/" + encodeURIComponent(id);
const bearer = (token: string): HeadersInit => ({
  Authorization: "Bearer " + token,
});
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (response.status === 410)
    throw new Error(
      "This link is no longer valid. Open the current link to continue.",
    );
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
    api<{ exchange: Exchange; hostToken: string }>(
      "/api/exchanges",
      post(input),
    ),
  get: (id: string, token: string) =>
    api<{ exchange: Exchange }>(path(id), { headers: bearer(token) }),
  join: (id: string, token: string, input: JoinInput) =>
    api<{ participantToken: string }>(
      path(id) + "/participants",
      post(input, token),
    ),
  manage: (id: string, token: string) =>
    api<Manage>(path(id) + "/manage", { headers: bearer(token) }),
  draw: (id: string, token: string) =>
    api<{ exchange: Exchange }>(path(id) + "/draw", post({}, token)),
  invite: (id: string, token: string) =>
    api<{ inviteToken: string }>(path(id) + "/invite", post({}, token)),
  roster: (
    id: string,
    token: string,
    participantId: string,
    action: "approve" | "remove",
  ) =>
    api<object>(path(id) + "/roster", post({ participantId, action }, token)),
  rotateOrganizer: (id: string, token: string) =>
    api<{ hostToken: string }>(path(id) + "/organizer-link", post({}, token)),
  rotateParticipant: (id: string, token: string) =>
    api<{ participantToken: string }>(
      path(id) + "/participant-link",
      post({}, token),
    ),
  delete: (id: string, token: string) =>
    api<{ deleted: true }>(path(id) + "/delete", post({}, token)),
  reveal: (id: string, token: string) =>
    api<Reveal>(path(id) + "/reveal", { headers: bearer(token) }),
};
