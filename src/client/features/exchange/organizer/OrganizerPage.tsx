import React, { useEffect, useState } from "react";
import { Alert } from "../../../shared/ui/Alert";
import { Screen } from "../../../shared/ui/Screen";
import { ShareLink } from "../../../shared/ui/ShareLink";
import { ExchangeMetadata } from "../ExchangeMetadata";
import { errorMessage, exchangeApi } from "../api";
import { exchangeLink } from "../links";
import type { ExchangeLink } from "../links";
import type { Manage } from "../../../../domain/exchange";
import { InvitePanel } from "./InvitePanel";
import { GuestRoster } from "./GuestRoster";
import { ExchangeSettings } from "./ExchangeSettings";
import type { Confirmation } from "./OrganizerConfirmation";

export function OrganizerPage({
  id,
  token,
  navigate,
  goHome,
}: {
  id: string;
  token: string;
  navigate: (link: ExchangeLink) => void;
  goHome: () => void;
}) {
  const [data, setData] = useState<Manage>();
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    exchangeApi
      .manage(id, token)
      .then((value) => {
        if (current) setData(value);
      })
      .catch((err) => {
        if (current) {
          setData(undefined);
          setInviteToken("");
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

  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      setConfirm(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function updateRoster(participantId: string, action: "approve" | "remove") {
    return perform(async () => {
      await exchangeApi.roster(id, token, participantId, action);
      setData(await exchangeApi.manage(id, token));
    });
  }

  function applyConfirmation() {
    if (!confirm) return;
    if (confirm.action === "remove") return updateRoster(confirm.id, "remove");
    return perform(async () => {
      if (confirm.action === "draw") {
        const { exchange } = await exchangeApi.draw(id, token);
        setData((current) => (current ? { ...current, exchange } : current));
        setInviteToken("");
      } else if (confirm.action === "rotate") {
        const { hostToken } = await exchangeApi.rotateOrganizer(id, token);
        navigate({ view: "organize", id, token: hostToken });
      } else {
        await exchangeApi.delete(id, token);
        goHome();
      }
    });
  }

  const refresh = () => setRetry((count) => count + 1);
  const cancel = () => setConfirm(null);
  const confirmAction = () => void applyConfirmation();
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
            <InvitePanel
              id={id}
              inviteToken={inviteToken}
              busy={busy}
              onGenerate={() =>
                void perform(async () => {
                  const { inviteToken } = await exchangeApi.invite(id, token);
                  setInviteToken(inviteToken);
                })
              }
            />
          )}
          <GuestRoster
            participants={data.participants}
            drawn={data.exchange.status === "drawn"}
            busy={busy}
            confirm={confirm}
            onRefresh={refresh}
            onApprove={(participantId) =>
              void updateRoster(participantId, "approve")
            }
            onRequest={setConfirm}
            onConfirm={confirmAction}
            onCancel={cancel}
          />
          <ExchangeSettings
            busy={busy}
            confirm={confirm}
            onRequest={setConfirm}
            onConfirm={confirmAction}
            onCancel={cancel}
          />
        </>
      )}
      {!data &&
        (busy ? (
          <p role="status">Loading the exchange…</p>
        ) : (
          error && (
            <button className="secondary" onClick={refresh}>
              Try again
            </button>
          )
        ))}
      <Alert error={error} />
    </Screen>
  );
}
