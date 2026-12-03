import React, { useEffect, useState } from "react";
import { Alert } from "../../../shared/ui/Alert";
import { Screen } from "../../../shared/ui/Screen";
import { ShareLink } from "../../../shared/ui/ShareLink";
import { errorMessage, exchangeApi } from "../api";
import { exchangeLink } from "../links";
import type { ExchangeLink } from "../links";
import type { Reveal } from "../../../../domain/exchange";

export function RevealPage({
  id,
  token,
  navigate,
}: {
  id: string;
  token: string;
  navigate: (link: ExchangeLink) => void;
}) {
  const [data, setData] = useState<Reveal>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [confirmRotate, setConfirmRotate] = useState(false);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    exchangeApi
      .reveal(id, token)
      .then((value) => {
        if (current) setData(value);
      })
      .catch((err) => {
        if (current) {
          setData(undefined);
          setError(errorMessage(err));
        }
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [id, token, retry]);
  async function rotate() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { participantToken } = await exchangeApi.rotateParticipant(
        id,
        token,
      );
      navigate({ view: "reveal", id, token: participantToken });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const excluded =
    data?.participant.status === "pending" && data.exchangeStatus === "drawn";
  return (
    <Screen
      kicker="YOUR PRIVATE REVEAL"
      title={
        data?.recipient
          ? "You’re gifting…"
          : data
            ? (data.participant.status === "pending"
                ? "Request sent, "
                : "You’re in, ") +
              data.participant.name +
              "!"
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
            ) : excluded ? (
              <>
                <h2>Not included in the draw</h2>
                <p>
                  The draw is complete. Only guests approved before the draw
                  receive an assignment.
                </p>
              </>
            ) : data.participant.status === "pending" ? (
              <>
                <h2>Waiting for approval</h2>
                <p>
                  Your organizer must approve you before you can be included in
                  the draw. Save this link to check again later.
                </p>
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
            Save this private link somewhere only you can access. It’s how you
            check your status or see an assignment.
          </p>
          <ShareLink
            privateLink
            value={exchangeLink({ view: "reveal", id, token })}
          />
          <div className="control-actions">
            {confirmRotate ? (
              <div className="notice confirm-actions">
                <p>
                  Your current private link will stop working immediately. Save
                  the replacement before you leave.
                </p>
                <div className="section-row">
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() => void rotate()}
                  >
                    Confirm private link replacement
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => setConfirmRotate(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="secondary compact"
                disabled={busy}
                onClick={() => setConfirmRotate(true)}
              >
                Replace my private link
              </button>
            )}
          </div>
        </>
      )}
      {busy && !data && <p role="status">Loading your reveal…</p>}
      {!excluded && !data?.recipient && (data || error) && (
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
