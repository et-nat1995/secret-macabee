import React from "react";
import { ShareLink } from "../../../shared/ui/ShareLink";
import { exchangeLink } from "../links";

export function InvitePanel({
  id,
  inviteToken,
  busy,
  onGenerate,
}: {
  id: string;
  inviteToken: string;
  busy: boolean;
  onGenerate: () => void;
}) {
  return (
    <div className="link-section">
      <h2>Invite your group</h2>
      <p>
        Share an invitation privately with the people you want to join. You’ll
        approve guests before they’re included in the draw.
      </p>
      {inviteToken && (
        <ShareLink
          key={inviteToken}
          value={exchangeLink({ view: "join", id, token: inviteToken })}
        />
      )}
      <div className="control-actions">
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={onGenerate}
        >
          {inviteToken ? "Replace invite link" : "Generate invite link"}
        </button>
      </div>
      <p className="muted">
        Copy the invite before you leave. Generating another link disables the
        previous invitation without removing existing guests.
      </p>
    </div>
  );
}
