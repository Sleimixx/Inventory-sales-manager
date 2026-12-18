"use client";

import { useActionState } from "react";
import { updateItem, deleteItem } from "./actions";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { money, num } from "@/lib/money";
import type { FormState } from "@/lib/form";

const initial: FormState = {};

export type ItemData = {
  id: string;
  name: string;
  stock: number;
  unitCost: number;
  lowStockAt: number | null;
};

function qty(n: number) {
  return num(n, Number.isInteger(n) ? 0 : 2);
}

export default function ItemRow({ item, unit }: { item: ItemData; unit: string }) {
  const [state, action, pending] = useActionState(updateItem, initial);
  const low = item.lowStockAt !== null && item.stock <= item.lowStockAt;

  return (
    <tr>
      <th scope="row">
        <span className="flex items-center gap-2">
          {item.name}
          {low && <span className="chip bg-amber-chip text-amber-text">Low</span>}
        </span>
      </th>
      <td className={`num !text-right ${low ? "font-medium text-amber-text" : ""}`}>{qty(item.stock)} {unit}</td>
      <td className="num !text-right">{money(item.unitCost)}</td>
      <td className="!py-2">
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={item.id} />
          <label className="sr-only" htmlFor={`cost-${item.id}`}>Cost per {unit}</label>
          <input id={`cost-${item.id}`} name="unitCost" type="number" min="0" step="0.01" defaultValue={item.unitCost}
            title={`Cost per ${unit}. With a restock, this is the new batch's price.`}
            className="input num !h-9 w-24" />
          <label className="sr-only" htmlFor={`add-${item.id}`}>Add stock</label>
          <input id={`add-${item.id}`} name="addStock" type="number" step="0.01" placeholder={`+ ${unit}`}
            className="input num !h-9 w-24" />
          <label className="sr-only" htmlFor={`low-${item.id}`}>Alert below</label>
          <input id={`low-${item.id}`} name="lowStockAt" type="number" min="0" step="0.01" defaultValue={item.lowStockAt ?? ""}
            placeholder="Alert" title={`Show as running low at or below this many ${unit}`}
            className="input num !h-9 w-20" />
          <button disabled={pending} className="btn-primary !h-9 px-3.5 text-[13px]">{pending ? "…" : "Save"}</button>
          {state.error && <span role="alert" className="msg-error w-full">{state.error}</span>}
        </form>
      </td>
      <td className="!py-2">
        <div className="flex justify-end">
          <ConfirmDeleteButton
            action={deleteItem}
            name="id"
            value={item.id}
            label={`Delete ${item.name}`}
            confirm={`Delete "${item.name}"? This can't be undone.`}
          />
        </div>
      </td>
    </tr>
  );
}
