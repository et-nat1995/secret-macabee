export type Route =
  | { view: "home" }
  | { view: "join"; id: string }
  | { view: "organize"; id: string; token: string }
  | { view: "reveal"; id: string; token: string }
  | { view: "invalid" };

export function readRoute(fragment: string): Route {
  const hash = fragment.slice(1);
  if (!hash) return { view: "home" };
  const match =
    /^(join|organize|reveal)=([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9_-]+))?$/.exec(
      hash,
    );
  if (!match) return { view: "invalid" };
  const [, view, id, token] = match;
  if (view === "join" && !token) return { view, id };
  if (view === "organize" && token) return { view, id, token };
  if (view === "reveal" && token) return { view, id, token };
  return { view: "invalid" };
}

export type ExchangeLink = Extract<Route, { id: string }>;

export function exchangeFragment(link: ExchangeLink): string {
  const shareKey = "token" in link ? `.${link.token}` : "";
  return `${link.view}=${link.id}${shareKey}`;
}

export function exchangeLink(link: ExchangeLink, location: Pick<Location, "origin" | "pathname"> = window.location): string {
  return `${location.origin}${location.pathname}#${exchangeFragment(link)}`;
}
