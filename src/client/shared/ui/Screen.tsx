import React from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function Screen({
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
