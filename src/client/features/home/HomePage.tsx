import React from "react";
import { Icon } from "../../shared/ui/Icon";
import type { ExchangeLink } from "../exchange/links";
import { CreateExchangeForm } from "./CreateExchangeForm";
import { Hero } from "./Hero";

export function HomePage({
  navigate,
}: {
  navigate: (link: ExchangeLink) => void;
}) {
  return (
    <>
      <Hero />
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
                <p>Guests request to join and can leave a little wish list.</p>
              </div>
            </li>
            <li>
              <span className="step-icon">
                <Icon type="spark" />
              </span>
              <div>
                <strong>Draw names in secret</strong>
                <p>
                  Approve guests before the draw. Each uses a private link to
                  see who they’re gifting.
                </p>
              </div>
            </li>
          </ol>
        </div>
        <CreateExchangeForm navigate={navigate} />
      </section>
    </>
  );
}
