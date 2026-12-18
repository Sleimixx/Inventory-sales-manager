"use client";

import { useActionState } from "react";
import { runProduction, type ProduceState } from "./actions";

const initial: ProduceState = {};

export default function ProduceForm({ recipes }: { recipes: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(runProduction, initial);

  return (
    <form action={action} className="card card-pad flex flex-col gap-4">
      <h2 className="card-title">Log a production run</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="field min-w-[220px] flex-1">
          Recipe
          <select name="recipeId" required className="input">
            {recipes.length === 0 && <option value="">— no recipes —</option>}
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label className="field w-32">
          Quantity
          <input name="quantity" type="number" min="1" step="1" defaultValue={1} className="input num" />
        </label>
        <button disabled={pending || recipes.length === 0} className="btn-primary">
          {pending ? "Producing…" : "Produce"}
        </button>
      </div>
      <p className="text-[13px] text-muted">Every ingredient is deducted from inventory at once, and the cost per unit is locked for later sales.</p>
      {state.error && <p role="alert" className="msg-error">{state.error}</p>}
      {state.ok && <p role="status" className="msg-ok">Production recorded.</p>}
    </form>
  );
}
