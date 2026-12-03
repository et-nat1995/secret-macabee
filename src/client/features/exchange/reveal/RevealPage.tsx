import React, { useEffect, useState } from "react";
import { Alert } from "../../../shared/ui/Alert";
import { Screen } from "../../../shared/ui/Screen";
import { ShareLink } from "../../../shared/ui/ShareLink";
import { errorMessage, exchangeApi } from "../api";
import { exchangeLink } from "../links";
import type { Reveal } from "../../../../domain/exchange";

export function RevealPage({ id, token }: { id: string; token: string }) {
  const [data, setData] = useState<Reveal>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    exchangeApi.reveal(id, token)
      .then((value) => {
        if (current) setData(value);
      })
      .catch((err) => {
        if (current) setError(errorMessage(err));
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [id, token, retry]);
  return (
    <Screen
      kicker="YOUR PRIVATE REVEAL"
      title={
        data?.recipient
          ? "You’re gifting…"
          : data
            ? "You’re in, " + data.participant.name + "!"
            : "Open your private link"
      }
    >
      {data && (
        <>
          <div className="notice reveal-box">
            {data.recipient ? (
              <>
                <h2>{data.recipient.name}</h2>
                {data.recipient.wishlist && (
                  <p className="wishlist">
                    <strong>Wish list</strong>
                    <br />
                    {data.recipient.wishlist}
                  </p>
                )}
              </>
            ) : (
              <>
                <h2>Names haven’t been drawn yet</h2>
                <p>
                  Come back with this same link after your organizer draws
                  names.
                </p>
              </>
            )}
          </div>
          <p>
            Save this private link somewhere only you can access. Anyone with it
            can see your assignment once names are drawn.
          </p>
          <ShareLink
            privateLink
            value={exchangeLink({ view: "reveal", id, token })}
          />
        </>
      )}
      {busy && !data && <p role="status">Loading your reveal…</p>}
      {!data?.recipient && (data || error) && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => setRetry((count) => count + 1)}
        >
          {busy ? "Checking…" : "Check again"}
        </button>
      )}
      <Alert error={error} />
    </Screen>
  );
}
