import React from "react";
import { Icon } from "../../shared/ui/Icon";
import type { Exchange } from "../../../domain/exchange";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export function ExchangeMetadata({ exchange }: { exchange: Exchange }) {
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
