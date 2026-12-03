import React from "react";
import type { ReactNode } from "react";
import { brand } from "../../brand";
import { Icon } from "../shared/ui/Icon";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <header className="masthead">
        <a className="wordmark" href={window.location.pathname}>
          <span className="brand-icon">
            <Icon type="spark" />
          </span>
          <span>
            {brand.lead} <b>{brand.name}</b>
          </span>
        </a>
        <span className="header-note">EIGHT NIGHTS. ONE SECRET.</span>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <Icon type="spark" /> Made for brighter nights.
      </footer>
    </div>
  );
}
