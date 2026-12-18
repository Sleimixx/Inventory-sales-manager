"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { IconTrash } from "@/components/icons";
import type { FormState } from "@/lib/form";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

const initial: FormState = {};

/**
 * Trash-icon button for deletes that can fail on a business rule
 * (e.g. "Item is used by a recipe"). Confirms first, then runs the
 * action; if the server returns an error it surfaces as a dismissable
 * toast instead of crashing the page.
 */
export default function ConfirmDeleteButton({
  action,
  name,
  value,
  confirm: confirmMessage,
  label,
  className = "icon-btn hover:bg-red-50 hover:text-loss",
  children,
}: {
  action: Action;
  name: string;
  value: string;
  confirm: string;
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!state.error) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 6000);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <>
      <form
        action={formAction}
        onSubmit={(e) => {
          if (!window.confirm(confirmMessage)) e.preventDefault();
        }}
      >
        <input type="hidden" name={name} value={value} />
        <button type="submit" disabled={pending} title={label} aria-label={label} className={className}>
          {children ?? <IconTrash size={17} />}
        </button>
      </form>

      {show && state.error && (
        <div role="alert" className="toast-error" onClick={() => setShow(false)}>
          {state.error}
        </div>
      )}
    </>
  );
}
