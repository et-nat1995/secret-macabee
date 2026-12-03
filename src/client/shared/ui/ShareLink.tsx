import React, { useState } from "react";
import { Icon } from "./Icon";

export function ShareLink({
  privateLink = false,
  value,
}: {
  privateLink?: boolean;
  value: string;
}) {
  const [copy, setCopy] = useState<string>("");
  const label = privateLink ? "Private link" : "Join link";
  return (
    <div className="share">
      <label>
        {label}
        <input
          aria-label={label}
          value={value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
      </label>
      <button
        type="button"
        className="secondary compact"
        onClick={async () => {
          try {
            await window.navigator.clipboard.writeText(value);
            setCopy(label + " copied.");
          } catch {
            setCopy("Select and copy the link above.");
          }
        }}
      >
        <Icon type="copy" />
        Copy {privateLink ? "private link" : "join link"}
      </button>
      {copy && <p role="status">{copy}</p>}
    </div>
  );
}
