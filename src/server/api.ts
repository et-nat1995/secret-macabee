import type { ApiEnv } from "./env";
import { InputError, fail, uuid } from "./http";
import {
  createExchange,
  getExchange,
  joinExchange,
  manageExchange,
  revealRecipient,
  drawExchange,
  createInvite,
  changeRoster,
  rotateOrganizerLink,
  rotateParticipantLink,
  removeExchange,
} from "./exchange/handlers";

export async function handleApi(request: Request, env: ApiEnv): Promise<Response> {
  try {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    if (request.method === "POST" && origin !== null && origin !== url.origin)
      return fail(403, "Open the exchange website to make changes.");
    if (url.pathname === "/api/exchanges" && request.method === "POST")
      return await createExchange(request, env);
    const parts = url.pathname.split("/");
    const [, api, exchanges, inputId, action] = parts;
    if (
      api === "api" &&
      exchanges === "exchanges" &&
      inputId &&
      uuid.test(inputId) &&
      (parts.length === 4 || (parts.length === 5 && action))
    ) {
      const id = inputId.toLowerCase();
      if (!action && request.method === "GET") return await getExchange(request, env, id);
      if (action === "participants" && request.method === "POST")
        return await joinExchange(request, env, id);
      if (action === "manage" && request.method === "GET")
        return await manageExchange(request, env, id);
      if (action === "reveal" && request.method === "GET")
        return await revealRecipient(request, env, id);
      if (action === "invite" && request.method === "POST")
        return await createInvite(request, env, id);
      if (action === "roster" && request.method === "POST")
        return await changeRoster(request, env, id);
      if (action === "organizer-link" && request.method === "POST")
        return await rotateOrganizerLink(request, env, id);
      if (action === "participant-link" && request.method === "POST")
        return await rotateParticipantLink(request, env, id);
      if (action === "delete" && request.method === "POST")
        return await removeExchange(request, env, id);
      if (action === "draw" && request.method === "POST")
        return await drawExchange(request, env, id);
    }
    return fail(404, "This request was not found.");
  } catch (error) {
    if (error instanceof InputError) return fail(400, error.message);
    return fail(500, "The exchange could not be processed. Please try again.");
  }
}
