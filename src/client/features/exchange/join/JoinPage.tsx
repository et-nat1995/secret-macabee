import React, { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Alert } from "../../../shared/ui/Alert";
import { Screen } from "../../../shared/ui/Screen";
import { ExchangeMetadata } from "../ExchangeMetadata";
import { errorMessage, exchangeApi } from "../api";
import type { ExchangeLink } from "../links";
import type { Exchange } from "../../../../domain/exchange";

export function JoinPage({
  id,
  token,
  navigate,
}: {
  id: string;
  token: string;
  navigate: (link: ExchangeLink) => void;
}) {
  const [exchange, setExchange] = useState<Exchange>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setError("");
    exchangeApi
      .get(id, token)
      .then((response) => {
        if (current) setExchange(response.exchange);
      })
      .catch((err) => {
        if (current) setError(errorMessage(err));
      });
    return () => {
      current = false;
    };
  }, [id, token, retry]);
  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const wishlist = String(form.get("wishlist") ?? "").trim();
    if (!name) {
      setError("Enter a name so your group knows who you are.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { participantToken } = await exchangeApi.join(id, token, {
        name,
        ...(wishlist ? { wishlist } : {}),
      });
      navigate({ view: "reveal", id, token: participantToken });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      kicker="YOU’RE INVITED"
      title={exchange?.title ?? "Join an exchange"}
    >
      {exchange ? (
        <>
          <ExchangeMetadata exchange={exchange} />
          {exchange.status === "drawn" ? (
            <p>
              The draw is complete, so this exchange is closed. Already joined?
              Open the private link you saved.
            </p>
          ) : (
            <form onSubmit={join}>
              <label htmlFor="guest-name">Your name</label>
              <input
                name="name"
                id="guest-name"
                required
                maxLength={80}
                autoComplete="name"
                placeholder="A name your group recognizes"
              />
              <label htmlFor="wishlist">
                Wish list <span>optional</span>
              </label>
              <textarea
                name="wishlist"
                id="wishlist"
                maxLength={500}
                rows={3}
                placeholder="Something you’d love, or a hint for your giver"
              />
              <button className="button" disabled={busy}>
                {busy ? "Joining…" : "Join exchange"}
              </button>
              <p className="muted">
                Your organizer will approve your request. Save your private link
                to check your approval and assignment.
              </p>
            </form>
          )}
        </>
      ) : error ? (
        <button
          type="button"
          className="secondary"
          onClick={() => setRetry((count) => count + 1)}
        >
          Try again
        </button>
      ) : (
        <p role="status">Loading your invitation…</p>
      )}
      <Alert error={error} />
    </Screen>
  );
}
