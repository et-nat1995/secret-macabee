import React from "react";

export function Alert({ error }: { error: string }) {
  return (
    error && (
      <p className="alert" role="alert">
        {error}
      </p>
    )
  );
}
