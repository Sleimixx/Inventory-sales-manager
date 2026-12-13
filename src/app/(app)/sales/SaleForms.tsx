"use client";

import { useActionState, useEffect, useRef } from "react";
import { recordSale, recordItemSale, type SaleState } from "./actions";

const initial: SaleState = {};

export type RunOption = { id: string; label: string; price: number };
export type ItemOption = { id: string; label: string };
export type ItemGroup = { category: string; items: ItemOption[] };

export function ProductionSaleForm({ runs }: { runs: RunOption[] }) {
  const [state, action, pending] = useActionState(recordSale, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (runs.length === 0) {
    return <p className="text-sm text-gray-500">Nothing produced to sell. Produce some first.</p>;
  }

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-sm">
          From production
          <select name="productionId" required className="block w-full sm:w-72 mt-1 border rounded px-2 py-1">
            {runs.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Qty
          <input name="quantity" type="number" min="1" step="1" defaultValue={1} className="block w-20 mt-1 border rounded px-2 py-1" />
        </label>
        <label className="text-sm">
          Unit price
          <input name="unitPrice" type="number" step="0.01" defaultValue={runs[0].price} className="block w-28 mt-1 border rounded px-2 py-1" />
        </label>
        <button disabled={pending} className="px-4 py-2 rounded bg-black text-white text-sm disabled:opacity-60">
          {pending ? "Recording…" : "Record"}
        </button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}

export function ItemSaleForm({ groups }: { groups: ItemGroup[] }) {
  const [state, action, pending] = useActionState(recordItemSale, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (groups.length === 0) {
    return <p className="text-sm text-gray-500">No inventory in stock to sell. Add items under Inventory.</p>;
  }

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <div className="flex flex-wrap gap-2 items-end">
        <label className="text-sm">
          Item
          <select name="itemId" required className="block w-full sm:w-72 mt-1 border rounded px-2 py-1">
            {groups.map((g) => (
              <optgroup key={g.category} label={g.category}>
                {g.items.map((it) => (
                  <option key={it.id} value={it.id}>{it.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Qty
          <input name="quantity" type="number" min="1" step="1" defaultValue={1} className="block w-20 mt-1 border rounded px-2 py-1" />
        </label>
        <label className="text-sm">
          Unit price
          <input name="unitPrice" type="number" step="0.01" defaultValue={0} className="block w-28 mt-1 border rounded px-2 py-1" />
        </label>
        <button disabled={pending} className="px-4 py-2 rounded bg-black text-white text-sm disabled:opacity-60">
          {pending ? "Recording…" : "Record"}
        </button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}

function FormFeedback({ state }: { state: SaleState }) {
  if (state.error) return <p className="text-sm text-red-600">{state.error}</p>;
  if (state.ok) return <p className="text-sm text-green-600">Sale recorded.</p>;
  return null;
}
