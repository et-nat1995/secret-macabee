import React, { useEffect, useState } from "react";
import { Alert } from "../../../shared/ui/Alert";
import { Icon } from "../../../shared/ui/Icon";
import { Screen } from "../../../shared/ui/Screen";
import { ShareLink } from "../../../shared/ui/ShareLink";
import { ExchangeMetadata } from "../ExchangeMetadata";
import { errorMessage, exchangeApi } from "../api";
import { exchangeLink } from "../links";
import type { Manage } from "../../../../domain/exchange";

export function OrganizerPage({ id, token }: { id: string; token: string }) {
  const [data, setData] = useState<Manage>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    exchangeApi.manage(id, token)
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
  async function draw() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { exchange } = await exchangeApi.draw(id, token);
      setData((current) => (current ? { ...current, exchange } : current));
      setConfirm(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      kicker="ORGANIZER SPACE"
      title={data?.exchange.title ?? "Manage your exchange"}
    >
      {data && (
        <>
          <ExchangeMetadata exchange={data.exchange} />
          <div className="link-section">
            <h2>Save your organizer link</h2>
            <p>
              Keep this link to yourself. It’s the only way to manage this
              exchange.
            </p>
            <ShareLink
              privateLink
              value={exchangeLink({ view: "organize", id, token })}
            />
          </div>
          {data.exchange.status === "open" && (
            <div className="link-section">
              <h2>Invite your group</h2>
              <p>
                Share this invitation link. Each guest gets a separate private
                link when they join.
              </p>
              <ShareLink value={exchangeLink({ view: "join", id })} />
            </div>
          )}
          <div className="link-section">
            <div className="section-row">
              <h2>Guests ({data.participants.length})</h2>
              <button
                className="secondary compact"
                disabled={busy}
                onClick={() => setRetry((count) => count + 1)}
              >
                Refresh list
              </button>
            </div>
            {data.participants.length ? (
              <ul className="guest-list">
                {data.participants.map((guest) => (
                  <li key={guest.id}>{guest.name}</li>
                ))}
              </ul>
            ) : (
              <p>No guests yet. Share the join link to get started.</p>
            )}
            {data.exchange.status === "drawn" ? (
              <p className="notice" role="status">
                Names are drawn. Guests can open the private links they saved;
                you can’t see their assignments here.
              </p>
            ) : confirm ? (
              <div className="notice">
                <p>Drawing closes sign-ups. Ready to draw names?</p>
                <div className="section-row">
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() => void draw()}
                  >
                    Confirm draw
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => setConfirm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  className="button"
                  disabled={busy || data.participants.length < 2}
                  onClick={() => setConfirm(true)}
                >
                  <Icon type="spark" /> Draw names
                </button>
                <p className="muted">
                  You’ll need at least 2 guests. Draw after everyone has joined.
                </p>
              </>
            )}
          </div>
        </>
      )}
      {!data &&
        (busy ? (
          <p role="status">Loading the exchange…</p>
        ) : (
          error && (
            <button
              className="secondary"
              onClick={() => setRetry((count) => count + 1)}
            >
              Try again
            </button>
          )
        ))}
      <Alert error={error} />
    </Screen>
  );
}
