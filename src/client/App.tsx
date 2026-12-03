import React, { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { keepFocusedFieldVisible } from "./form-viewport";

type Exchange = {
  id: string;
  title: string;
  budget?: string | number | null;
  date?: string | null;
  status: "open" | "drawn";
};
type Route =
  | { view: "home" }
  | { view: "join"; id: string }
  | { view: "organize" | "reveal"; id: string; token: string }
  | { view: "invalid" };
type Guest = { id: string; name: string };
type Reveal = {
  participant: { name: string };
  recipient: { name: string; wishlist?: string | null } | null;
};
type Manage = { exchange: Exchange; participants: Guest[] };
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function readRoute(): Route {
  const hash = window.location.hash.slice(1);
  if (!hash) return { view: "home" };
  const match =
    /^(join|organize|reveal)=([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9_-]+))?$/.exec(
      hash,
    );
  if (!match) return { view: "invalid" };
  const [, view, id, token] = match;
  if (view === "join" && !token) return { view, id };
  if ((view === "organize" || view === "reveal") && token)
    return { view, id, token };
  return { view: "invalid" };
}

const path = (id: string) => "/api/exchanges/" + encodeURIComponent(id);
const bearer = (token: string): HeadersInit => ({
  Authorization: "Bearer " + token,
});
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body)
    throw new Error(
      body?.error?.message ?? "Something went wrong. Please try again.",
    );
  return body as T;
}
function post(payload: object, token?: string): RequestInit {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? bearer(token) : {}),
    },
    body: JSON.stringify(payload),
  };
}
function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
function linkFor(fragment: string) {
  return window.location.origin + window.location.pathname + "#" + fragment;
}

function Icon({
  type,
}: {
  type: "spark" | "gift" | "link" | "arrow" | "lock" | "copy";
}) {
  const paths = {
    spark: (
      <>
        <path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" />
      </>
    ),
    gift: (
      <>
        <path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C8 9 6 8 6 6a2 2 0 0 1 4-1l2 4Zm0 0c4 0 6-1 6-3a2 2 0 0 0-4-1l-2 4Z" />
      </>
    ),
    link: (
      <path d="M10 14 14 10m-6 7-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m6-3 2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0" />
    ),
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 1 1 8 0v3M12 15v2" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
      </>
    ),
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[type]}
    </svg>
  );
}

function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0 0 760 640"
      role="img"
      aria-label="A glowing Chanukah menorah beside wrapped gifts on a midnight-blue table"
    >
      <defs>
        <radialGradient id="moon">
          <stop stopColor="#456fa4" stopOpacity=".50" />
          <stop offset="1" stopColor="#254474" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="glow">
          <stop stopColor="#fcca81" stopOpacity=".54" />
          <stop offset="1" stopColor="#fcca81" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="silver" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#6b88ae" />
          <stop offset=".47" stopColor="#d9e8f5" />
          <stop offset="1" stopColor="#7698bd" />
        </linearGradient>
        <linearGradient id="gift" x2="1" y2="1">
          <stop stopColor="#4e76a1" />
          <stop offset="1" stopColor="#1f4578" />
        </linearGradient>
        <linearGradient id="paper" x2="1" y2="1">
          <stop stopColor="#e6ebec" />
          <stop offset="1" stopColor="#99adcb" />
        </linearGradient>
        <linearGradient id="table" x2="0" y2="1">
          <stop stopColor="#172f55" />
          <stop offset="1" stopColor="#0d1b34" />
        </linearGradient>
        <filter id="blur">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <pattern
          id="paperDots"
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M9 4v4M7 6h4"
            stroke="#dae6f0"
            strokeOpacity=".25"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <path fill="#111f3b" d="M0 0h760v640H0z" />
      <ellipse cx="402" cy="285" rx="363" ry="344" fill="url(#moon)" />
      <path
        d="M148 487V302a229 229 0 0 1 458 0v185"
        fill="none"
        stroke="#adbedb"
        strokeOpacity=".20"
        strokeWidth="2"
      />
      <path
        d="M162 480V304a215 215 0 0 1 430 0v176"
        fill="none"
        stroke="#adbedb"
        strokeOpacity=".10"
      />
      <g fill="#a3bcdd">
        <circle cx="113" cy="175" r="1.5" />
        <circle cx="658" cy="142" r="2" />
        <circle cx="108" cy="330" r="1.5" />
        <circle cx="650" cy="334" r="2" />
        <circle cx="223" cy="197" r="1.5" />
        <circle cx="543" cy="162" r="1.7" />
        <circle cx="263" cy="120" r="1" />
        <circle cx="599" cy="239" r="1.4" />
        <circle cx="193" cy="281" r="1" />
        <circle cx="680" cy="263" r="1.1" />
        <circle cx="292" cy="158" r="1.7" />
        <circle cx="460" cy="120" r="1.4" />
      </g>
      <g fill="none" stroke="#f1c483" strokeWidth="1.5">
        <path d="M170 121v22m-11-11h22M598 114v20m-10-10h20M667 216v12m-6-6h12M97 246v12m-6-6h12M522 98v10m-5-5h10M376 126v14m-7-7h14" />
      </g>
      <path fill="url(#table)" d="M0 474h760v166H0z" />
      <path d="M0 474h760" stroke="#7c9fc0" strokeOpacity=".36" />
      <ellipse
        cx="384"
        cy="495"
        rx="266"
        ry="29"
        fill="#08152c"
        opacity=".7"
        filter="url(#blur)"
      />
      <g
        fill="none"
        stroke="url(#silver)"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <path d="M380 203v268" />
        <path d="M211 277v29c0 85 77 128 169 128s169-43 169-128v-29" />
        <path d="M253 278v23c0 66 56 106 127 106s127-40 127-106v-23" />
        <path d="M295 277v24c0 48 37 77 85 77s85-29 85-77v-24" />
        <path d="M337 278v24c0 29 20 48 43 48s43-19 43-48v-24" />
      </g>
      <path
        d="M380 449c0 22-21 33-51 34h102c-30-1-51-12-51-34Z"
        fill="url(#silver)"
      />
      <path
        d="M321 488h118"
        stroke="#b6d0e5"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[211, 253, 295, 337, 380, 423, 465, 507, 549].map((x) => {
        const y = x === 380 ? 180 : 236;
        return (
          <g key={x}>
            <circle cx={x} cy={y - 4} r="42" fill="url(#glow)" />
            <rect
              x={x - 4}
              y={y + 7}
              width="8"
              height="38"
              rx="2"
              fill="#dbe6ee"
            />
            <path
              d={
                "M" +
                x +
                " " +
                (y + 5) +
                "c-10 0-7-10 1-20-2 9 7 11 4 17-1 2-3 3-5 3z"
              }
              fill="#ffcf88"
            />
            <path
              d={"M" + x + " " + (y + 3) + "c-4 0-3-4 0-8 0 4 3 5 2 7l-2 1z"}
              fill="#fff2be"
            />
            <path
              d={"M" + (x - 10) + " " + (y + 44) + "h20"}
              stroke="#c5d8e8"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <g transform="translate(118 430) rotate(-5)">
        <rect x="0" y="28" width="116" height="76" rx="4" fill="url(#gift)" />
        <rect
          x="0"
          y="28"
          width="116"
          height="76"
          rx="4"
          fill="url(#paperDots)"
        />
        <rect x="-5" y="21" width="126" height="19" rx="3" fill="#7897b9" />
        <path d="M57 25v79" stroke="#e8bc80" strokeWidth="14" />
        <path
          d="M56 25C36 25 29 14 34 8 41 1 50 12 57 25c8-15 17-24 24-16 4 7-5 15-25 16z"
          fill="none"
          stroke="#efc68a"
          strokeWidth="3"
        />
      </g>
      <g transform="translate(551 445) rotate(6)">
        <rect x="0" y="20" width="96" height="60" rx="4" fill="url(#paper)" />
        <rect x="-4" y="16" width="104" height="16" rx="3" fill="#d3deec" />
        <path d="M48 20v60" stroke="#355a89" strokeWidth="12" />
        <path
          d="M48 19C31 21 23 12 28 6c5-4 14 3 20 13 5-10 15-17 20-13 5 6-3 15-20 13z"
          fill="none"
          stroke="#456991"
          strokeWidth="3"
        />
      </g>
      <g fill="#c4a16e" opacity=".73">
        <ellipse cx="266" cy="534" rx="10" ry="3" />
        <ellipse cx="281" cy="543" rx="8" ry="2.5" />
        <ellipse cx="513" cy="523" rx="9" ry="3" />
        <ellipse cx="507" cy="533" rx="7" ry="2" />
      </g>
      <path
        d="M283 554c43 10 141 10 188 0"
        fill="none"
        stroke="#6080a5"
        strokeOpacity=".22"
      />
    </svg>
  );
}

function Meta({ exchange }: { exchange: Exchange }) {
  if (exchange.budget == null && !exchange.date) return null;
  return (
    <div className="metadata">
      {exchange.budget != null && (
        <span>
          <Icon type="gift" />{" "}
          {typeof exchange.budget === "number" ||
          /^\d+(\.\d+)?$/.test(exchange.budget)
            ? currency.format(Number(exchange.budget))
            : exchange.budget}{" "}
          budget
        </span>
      )}
      {exchange.date && (
        <span>
          <Icon type="spark" />{" "}
          <time dateTime={exchange.date}>
            {new Intl.DateTimeFormat("en-US", {
              dateStyle: "medium",
              timeZone: "UTC",
            }).format(new Date(exchange.date))}
          </time>
        </span>
      )}
    </div>
  );
}

function ShareLink({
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

function Screen({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="screen">
      <span className="screen-symbol">
        <Icon type="gift" />
      </span>
      <p className="eyebrow">{kicker}</p>
      <h1>{title}</h1>
      {children}
    </section>
  );
}
function Alert({ error }: { error: string }) {
  return (
    error && (
      <p className="alert" role="alert">
        {error}
      </p>
    )
  );
}

function Home({ jump }: { jump: (fragment: string) => void }) {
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
      const { exchange, hostToken } = await api<{
        exchange: Exchange;
        hostToken: string;
      }>(
        "/api/exchanges",
        post({
          title,
          ...(budget ? { budget } : {}),
          ...(date ? { date } : {}),
        }),
      );
      jump("organize=" + exchange.id + "." + hostToken);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <Icon type="spark" /> A CHANUKAH GIFT EXCHANGE
          </p>
          <h1>
            A little light.
            <br />A little <em>mystery.</em>
          </h1>
          <p className="lede">
            Bring your favorite people together for a secret Chanukah gift
            exchange. Draw names, keep the surprise, and make someone’s night.
          </p>
          <div className="hero-actions">
            <a
              className="button"
              href="#create"
              onClick={(event) => {
                event.preventDefault();
                const heading = document.getElementById("create");
                heading?.focus({ preventScroll: true });
                heading?.scrollIntoView({ block: "start" });
              }}
            >
              Start an exchange <Icon type="arrow" />
            </a>
            <span>
              <Icon type="lock" /> No accounts. Just private links.
            </span>
          </div>
        </div>
        <HeroArt />
      </section>
      <section className="getting-started">
        <div>
          <p className="eyebrow">
            <Icon type="spark" /> HOW IT WORKS
          </p>
          <h2>Gather. Draw. Give.</h2>
          <ol className="steps">
            <li>
              <span className="step-icon">
                <Icon type="gift" />
              </span>
              <div>
                <strong>Set up your exchange</strong>
                <p>Give it a name and add a budget or date if you like.</p>
              </div>
            </li>
            <li>
              <span className="step-icon">
                <Icon type="link" />
              </span>
              <div>
                <strong>Share one join link</strong>
                <p>Guests enter their name and can leave a little wish list.</p>
              </div>
            </li>
            <li>
              <span className="step-icon">
                <Icon type="spark" />
              </span>
              <div>
                <strong>Draw names in secret</strong>
                <p>
                  Each guest uses their private link to see who they’re gifting.
                </p>
              </div>
            </li>
          </ol>
        </div>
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
      </section>
    </>
  );
}

function Join({ id, jump }: { id: string; jump: (fragment: string) => void }) {
  const [exchange, setExchange] = useState<Exchange>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setError("");
    api<{ exchange: Exchange }>(path(id))
      .then((response) => {
        if (current) setExchange(response.exchange);
      })
      .catch((err) => {
        if (current) setError(errorMessage(err));
      });
    return () => {
      current = false;
    };
  }, [id, retry]);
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
      const { participantToken } = await api<{ participantToken: string }>(
        path(id) + "/participants",
        post({ name, ...(wishlist ? { wishlist } : {}) }),
      );
      jump("reveal=" + id + "." + participantToken);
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
          <Meta exchange={exchange} />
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
                Save your private link after joining. It’s how you’ll see your
                assignment.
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

function Organize({ id, token }: { id: string; token: string }) {
  const [data, setData] = useState<Manage>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    api<Manage>(path(id) + "/manage", { headers: bearer(token) })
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
      const { exchange } = await api<{ exchange: Exchange }>(
        path(id) + "/draw",
        post({}, token),
      );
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
          <Meta exchange={data.exchange} />
          <div className="link-section">
            <h2>Save your organizer link</h2>
            <p>
              Keep this link to yourself. It’s the only way to manage this
              exchange.
            </p>
            <ShareLink
              privateLink
              value={linkFor("organize=" + id + "." + token)}
            />
          </div>
          {data.exchange.status === "open" && (
            <div className="link-section">
              <h2>Invite your group</h2>
              <p>
                Share this invitation link. Each guest gets a separate private
                link when they join.
              </p>
              <ShareLink value={linkFor("join=" + id)} />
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

function RevealView({ id, token }: { id: string; token: string }) {
  const [data, setData] = useState<Reveal>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    api<Reveal>(path(id) + "/reveal", { headers: bearer(token) })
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
            value={linkFor("reveal=" + id + "." + token)}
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

export function App() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => keepFocusedFieldVisible(window), []);
  useEffect(() => {
    function sync() {
      setRoute(readRoute());
    }
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function jump(fragment: string) {
    window.history.replaceState(null, "", "#" + fragment);
    setRoute(readRoute());
    document.documentElement.scrollTop = 0;
  }
  return (
    <div className="site">
      <header className="masthead">
        <a className="wordmark" href={window.location.pathname}>
          <span className="brand-icon">
            <Icon type="spark" />
          </span>
          <span>
            Secret <b>Macabee</b>
          </span>
        </a>
        <span className="header-note">EIGHT NIGHTS. ONE SECRET.</span>
      </header>
      <main>
        {route.view === "home" && <Home jump={jump} />}
        {route.view === "join" && (
          <Join key={route.id} id={route.id} jump={jump} />
        )}
        {route.view === "organize" && (
          <Organize
            key={route.id + "." + route.token}
            id={route.id}
            token={route.token}
          />
        )}
        {route.view === "reveal" && (
          <RevealView
            key={route.id + "." + route.token}
            id={route.id}
            token={route.token}
          />
        )}
        {route.view === "invalid" && (
          <Screen
            kicker="LINK NOT RECOGNIZED"
            title="This link doesn’t look right"
          >
            <p>
              Open the full invitation or private link, including everything
              after the #.
            </p>
          </Screen>
        )}
      </main>
      <footer className="site-footer">
        <Icon type="spark" /> Made for brighter nights.
      </footer>
    </div>
  );
}
