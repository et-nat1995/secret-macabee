import React from "react";
import { Icon } from "../../shared/ui/Icon";
import { HeroArt } from "./HeroArt";

export function Hero() {
  return (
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
          Bring your favorite people together for a secret Chanukah gift exchange. Draw names, keep
          the surprise, and make someone’s night.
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
  );
}
