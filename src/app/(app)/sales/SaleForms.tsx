"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { recordSale, recordItemSale, type SaleState } from "./actions";
import { money, num } from "@/lib/money";

const initial: SaleState = {};

export type RunOption = { id: string; label: string; price: number; cogs: number; avail: number };
export type ItemOption = { id: string; label: string; cogs: number; stock: number; unit: string };
export type ItemGroup = { category: string; items: ItemOption[] };

type Mode = "produced" | "inventory";

export function NewSaleForm({ runs, groups }: { runs: RunOption[]; groups: ItemGroup[] }) {
  const items = groups.flatMap((g) => g.items);
  const [mode, setMode] = useState<Mode>(runs.length > 0 || items.length === 0 ? "produced" : "inventory");
  const [runId, setRunId] = useState(runs[0]?.id ?? "");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState(String(runs[0]?.price ?? 0));

  const [runState, runAction, runPending] = useActionState(recordSale, initial);
  const [itemState, itemAction, itemPending] = useActionState(recordItemSale, initial);
  const state = mode === "produced" ? runState : itemState;
  const pending = mode === "produced" ? runPending : itemPending;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) setQty("1");
  }, [state]);

  // After a sale a run or item can drop out of the list; fall back to the first one.
  const run = runs.find((r) => r.id === runId) ?? runs[0];
  const item = items.find((i) => i.id === itemId) ?? items[0];
  const unitCost = mode === "produced" ? run?.cogs ?? 0 : item?.cogs ?? 0;

  const q = Math.max(0, Number(qty) || 0);
  const p = Math.max(0, Number(price) || 0);
  const revenue = q * p;
  const cogs = q * unitCost;
  const profit = revenue - cogs;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  function switchMode(m: Mode) {
    setMode(m);
    if (m === "produced") setPrice(String(run?.price ?? 0));
    else setPrice("0");
  }

  function onPickRun(id: string) {
    setRunId(id);
    const r = runs.find((x) => x.id === id);
    if (r) setPrice(String(r.price));
  }

  const empty = mode === "produced" ? runs.length === 0 : items.length === 0;

  return (
    <section className="grid items-start gap-4 lg:grid-cols-3">
      <form
        ref={formRef}
        action={mode === "produced" ? runAction : itemAction}
        className="card card-pad flex min-w-0 flex-col gap-5 lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="card-title">New sale</h2>
          <div role="group" aria-label="Sell from" className="segmented">
            <button type="button" onClick={() => switchMode("produced")} aria-pressed={mode === "produced"}
              className={`segment ${mode === "produced" ? "segment-on" : ""}`}>Produced stock</button>
            <button type="button" onClick={() => switchMode("inventory")} aria-pressed={mode === "inventory"}
              className={`segment ${mode === "inventory" ? "segment-on" : ""}`}>Inventory item</button>
          </div>
        </div>

        {empty ? (
          <p className="text-sm text-muted">
            {mode === "produced"
              ? "Nothing produced to sell yet. Log a production run first."
              : "No inventory in stock to sell. Add items under Inventory."}
          </p>
        ) : (
          <>
            {mode === "produced" ? (
              <label className="field">
                Production run
                <select name="productionId" required value={run?.id ?? ""} onChange={(e) => onPickRun(e.target.value)} className="input">
                  {runs.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </label>
            ) : (
              <label className="field">
                Item
                <select name="itemId" required value={item?.id ?? ""} onChange={(e) => setItemId(e.target.value)} className="input">
                  {groups.map((g) => (
                    <optgroup key={g.category} label={g.category}>
                      {g.items.map((it) => <option key={it.id} value={it.id}>{it.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}

            <div className="grid grid-cols-2 gap-4">
              <label className="field">
                Quantity
                <input name="quantity" type="number" min="1" step="1" required value={qty}
                  onChange={(e) => setQty(e.target.value)} className="input num" />
              </label>
              <label className="field">
                Unit price ($)
                <input name="unitPrice" type="number" min="0" step="0.01" required value={price}
                  onChange={(e) => setPrice(e.target.value)} className="input num" />
              </label>
            </div>

            <p className="text-[13px] text-muted">
              {mode === "produced"
                ? `${run?.avail ?? 0} available in this run. Cost of goods is locked at ${money(unitCost)} per unit.`
                : `${num(item?.stock ?? 0)} ${item?.unit ?? ""} in stock. Selling deducts stock at the current cost of ${money(unitCost)} per unit.`}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {state.error && <p role="alert" className="msg-error mr-auto">{state.error}</p>}
              {state.ok && !state.error && <p role="status" className="msg-ok mr-auto">Sale recorded.</p>}
              <button type="button" onClick={() => { setQty("1"); switchMode(mode); }} className="btn-secondary">Clear</button>
              <button disabled={pending} className="btn-primary">{pending ? "Recording…" : "Record sale"}</button>
            </div>
          </>
        )}
      </form>

      <aside aria-label="Sale summary" className="card-dark flex min-w-0 flex-col gap-4 p-6">
        <h2 className="card-title">Summary</h2>
        <div className="flex justify-between text-sm"><span className="text-ink-soft">Revenue</span><span className="num">{money(revenue)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-ink-soft">Cost of goods</span><span className="num">{money(cogs)}</span></div>
        <div className="h-px bg-ink-line" />
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">Profit</span>
          <span className={`num font-display text-[30px] font-semibold ${profit < 0 ? "text-[#F97066]" : "text-accent-bright"}`}>
            {profit < 0 ? "−" : ""}{money(Math.abs(profit))}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-xs text-ink-soft"><span>Margin</span><span className="num">{num(margin, 1)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-line">
            <div className="h-full rounded-full bg-accent-bright" style={{ width: `${Math.max(0, Math.min(100, margin))}%` }} />
          </div>
        </div>
      </aside>
    </section>
  );
}
