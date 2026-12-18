"use client";

import { useActionState, useEffect, useRef } from "react";
import { createItem } from "./actions";
import { IconPlus } from "@/components/icons";
import type { FormState } from "@/lib/form";

const initial: FormState = {};

export default function AddItemForm({ categoryId, unit }: { categoryId: string; unit: string }) {
  const [state, action, pending] = useActionState(createItem, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card card-pad flex flex-wrap items-end gap-3">
      <h2 className="card-title w-full">Add item</h2>
      <input type="hidden" name="categoryId" value={categoryId} />
      <label className="field min-w-[180px] flex-1">
        Name
        <input name="name" required placeholder="Item name" className="input" />
      </label>
      <label className="field w-32">
        Cost per {unit} ($)
        <input name="unitCost" type="number" min="0" step="0.01" placeholder="0.00" className="input num" />
      </label>
      <label className="field w-36">
        Starting stock ({unit})
        <input name="stock" type="number" min="0" step="0.01" placeholder="0" className="input num" />
      </label>
      <label className="field w-36">
        Alert below ({unit})
        <input name="lowStockAt" type="number" min="0" step="0.01" placeholder="Optional" className="input num" />
      </label>
      <button disabled={pending} className="btn-primary"><IconPlus size={16} /> Add</button>
      {state.error && <p role="alert" className="msg-error w-full">{state.error}</p>}
    </form>
  );
}
