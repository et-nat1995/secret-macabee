import React, { useState } from "react";
import type { FormEvent } from "react";
import { Alert } from "../../shared/ui/Alert";
import { FormField } from "../../shared/ui/FormField";
import { Icon } from "../../shared/ui/Icon";
import { errorMessage, exchangeApi } from "../exchange/api";
import type { ExchangeLink } from "../exchange/links";

export function CreateExchangeForm({ navigate }: { navigate: (link: ExchangeLink) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const budget = String(form.get("budget") ?? "");
    const date = String(form.get("date") ?? "");
    if (!title) {
      setError("Give your exchange a name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { exchange, hostToken } = await exchangeApi.create({
        title,
        ...(budget ? { budget } : {}),
        ...(date ? { date } : {}),
      });
      navigate({ view: "organize", id: exchange.id, token: hostToken });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="create-card">
      <h2 id="create" tabIndex={-1}>
        Start an exchange
      </h2>
      <p>Make it yours in under a minute.</p>
      <form onSubmit={create}>
        <FormField
          id="title"
          label="Exchange name"
          advance={{ label: "Next: budget", target: "budget" }}
        >
          <input
            id="title"
            name="title"
            placeholder="e.g. The Cohen family gift exchange"
            maxLength={100}
            enterKeyHint="next"
            required
          />
        </FormField>
        <div className="form-pair">
          <FormField
            id="budget"
            label="Budget"
            optional
            advance={{ label: "Next: gift date", target: "date" }}
          >
            <input
              id="budget"
              name="budget"
              type="number"
              inputMode="decimal"
              enterKeyHint="next"
              min="1"
              step="0.01"
              placeholder="30.00"
            />
          </FormField>
          <FormField
            id="date"
            label="Gift date"
            optional
            advance={{ label: "Done editing", target: "finish" }}
          >
            <input id="date" name="date" type="date" />
          </FormField>
        </div>
        <Alert error={error} />
        <button type="submit" name="finish" className="button" disabled={busy}>
          {busy ? "Creating…" : "Create exchange"} <Icon type="arrow" />
        </button>
      </form>
    </div>
  );
}
