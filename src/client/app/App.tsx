import React, { useEffect, useState } from "react";
import { AppShell } from "./AppShell";
import { exchangeFragment, readRoute } from "../features/exchange/links";
import type { ExchangeLink } from "../features/exchange/links";
import { HomePage } from "../features/home/HomePage";
import { JoinPage } from "../features/exchange/join/JoinPage";
import { OrganizerPage } from "../features/exchange/organizer/OrganizerPage";
import { RevealPage } from "../features/exchange/reveal/RevealPage";
import { Screen } from "../shared/ui/Screen";
import { keepFocusedFieldVisible } from "../shared/browser/form-viewport";

const currentRoute = () => readRoute(window.location.hash);

export function App() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => keepFocusedFieldVisible(window), []);
  useEffect(() => {
    const sync = () => setRoute(currentRoute());
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  function navigate(link: ExchangeLink) {
    window.history.replaceState(null, "", "#" + exchangeFragment(link));
    setRoute(link);
    document.documentElement.scrollTop = 0;
  }

  function goHome() {
    window.history.replaceState(null, "", window.location.pathname);
    setRoute({ view: "home" });
    document.documentElement.scrollTop = 0;
  }

  function page() {
    switch (route.view) {
      case "home":
        return <HomePage navigate={navigate} />;
      case "join":
        return (
          <JoinPage
            key={route.id + "." + route.token}
            id={route.id}
            token={route.token}
            navigate={navigate}
          />
        );
      case "organize":
        return (
          <OrganizerPage
            key={route.id + "." + route.token}
            id={route.id}
            token={route.token}
            navigate={navigate}
            goHome={goHome}
          />
        );
      case "reveal":
        return (
          <RevealPage
            key={route.id + "." + route.token}
            id={route.id}
            token={route.token}
            navigate={navigate}
          />
        );
      case "invalid":
        return (
          <Screen
            kicker="LINK NOT RECOGNIZED"
            title="This link doesn’t look right"
          >
            <p>
              Open the full invitation or private link, including everything
              after the #.
            </p>
          </Screen>
        );
    }
  }

  return <AppShell>{page()}</AppShell>;
}
