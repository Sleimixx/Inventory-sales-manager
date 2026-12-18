"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCategory } from "./actions";
import { IconPlus } from "@/components/icons";
import type { FormState } from "@/lib/form";

const initial: FormState = {};

export default function AddCategoryForm() {
  const [state, action, pending] = useActionState(createCategory, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card card-pad flex flex-wrap items-end gap-3">
      <h2 className="card-title w-full">Add category</h2>
      <label className="field min-w-[200px] flex-1">
        Name
        <input name="name" required placeholder="e.g. Wax, Paint, Fabric" className="input" />
      </label>
      <label className="field w-40">
        Unit
        <input name="unit" placeholder="g, ml, pcs…" defaultValue="pcs" className="input" />
      </label>
      <button disabled={pending} className="btn-primary"><IconPlus size={16} /> Add</button>
      {state.error && <p role="alert" className="msg-error w-full">{state.error}</p>}
    </form>
  );
}
