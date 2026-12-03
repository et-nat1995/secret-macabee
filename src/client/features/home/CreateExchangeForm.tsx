import React, { useState } from "react";
import type { FormEvent } from "react";
import { Alert } from "../../shared/ui/Alert";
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
      <h2 id="create" tabIndex={-1}>Start an exchange</h2>
      <p>Make it yours in under a minute.</p>
      <form onSubmit={create}>
        <label htmlFor="title">Exchange name</label>
        <input
          id="title"
          name="title"
          placeholder="e.g. The Cohen family gift exchange"
          maxLength={100}
          required
        />
        <div className="form-pair">
          <div>
            <label htmlFor="budget">
              Budget <span>optional</span>
            </label>
            <input
              id="budget"
              name="budget"
              type="number"
              min="1"
              step="0.01"
              placeholder="30.00"
            />
          </div>
          <div>
            <label htmlFor="date">
              Gift date <span>optional</span>
            </label>
            <input id="date" name="date" type="date" />
          </div>
        </div>
        <Alert error={error} />
        <button className="button" disabled={busy}>
          {busy ? "Creating…" : "Create exchange"} <Icon type="arrow" />
        </button>
      </form>
    </div>
  );
}
