import React from "react";
import type { ReactNode } from "react";
import { usesTouchKeyboard } from "../browser/form-viewport";

type Advance = { label: string; target: string };

/** Show a field-local action above the keyboard instead of below the active input. */
export function FormField({
  id,
  label,
  optional,
  advance,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  advance?: Advance;
  children: ReactNode;
}) {
  function focusNext(form: HTMLFormElement | null) {
    const item = advance && form?.elements.namedItem(advance.target);
    if (
      item &&
      "matches" in item &&
      "focus" in item &&
      typeof item.focus === "function" &&
      !item.matches(":disabled")
    ) {
      item.focus();
      return true;
    }
    return false;
  }

  return (
    <div
      className="form-field"
      onKeyDown={(event) => {
        const field = event.target as HTMLInputElement;
        if (
          event.key === "Enter" &&
          !event.nativeEvent.isComposing &&
          field.id === id &&
          field.getAttribute("enterkeyhint") === "next" &&
          usesTouchKeyboard(window) &&
          focusNext(field.form)
        ) {
          event.preventDefault();
        }
      }}
    >
      <div className="form-field__heading">
        <label htmlFor={id}>
          {label}
          {optional && (
            <>
              {" "}
              <span>optional</span>
            </>
          )}
        </label>
        {advance && (
          <button
            type="button"
            className="form-field__advance"
            onClick={(event) => focusNext(event.currentTarget.form)}
          >
            {advance.label}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
