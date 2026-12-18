import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { createCategory } from "./actions";
import { money, num } from "@/lib/money";
import { IconChevronRight, IconPlus } from "@/components/icons";

export const dynamic = "force-dynamic";

function qty(n: number) {
  return num(n, Number.isInteger(n) ? 0 : 2);
}

export default async function InventoryHome() {
  const user = await requireUser();
  const categories = await prisma.category.findMany({
    where: { userId: user.id },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { items: { select: { stock: true, unitCost: true, lowStockAt: true } } },
  });

  const cards = categories.map((c) => ({
    id: c.id,
    name: c.name,
    unit: c.unit,
    itemCount: c.items.length,
    // Every item in a category shares the category's unit, so their stock adds up.
    totalStock: c.items.reduce((s, it) => s + it.stock, 0),
    value: c.items.reduce((s, it) => s + it.stock * it.unitCost, 0),
    low: c.items.filter((it) => it.lowStockAt !== null && it.stock <= it.lowStockAt).length,
  }));
  const totalValue = cards.reduce((s, c) => s + c.value, 0);
  const totalItems = cards.reduce((s, c) => s + c.itemCount, 0);

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">
            {cards.length} categor{cards.length === 1 ? "y" : "ies"} · {totalItems} item{totalItems === 1 ? "" : "s"} · {money(totalValue)} in stock
          </span>
          <h1 className="page-title">Inventory</h1>
        </div>
      </header>

      <form action={createCategory} className="card card-pad flex flex-wrap items-end gap-3">
        <h2 className="card-title w-full">Add category</h2>
        <label className="field min-w-[200px] flex-1">
          Name
          <input name="name" required placeholder="e.g. Wax, Paint, Fabric" className="input" />
        </label>
        <label className="field w-40">
          Unit
          <input name="unit" placeholder="g, ml, pcs…" defaultValue="pcs" className="input" />
        </label>
        <button className="btn-primary"><IconPlus size={16} /> Add</button>
      </form>

      {cards.length === 0 ? (
        <p className="card card-pad text-sm text-muted">No categories yet. Add one above to start tracking stock.</p>
      ) : (
        <section aria-label="Categories" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <Link
              key={c.id}
              href={`/inventory/${c.id}`}
              className="card group flex flex-col gap-4 p-5 transition hover:border-accent/40 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-display text-lg font-semibold">{c.name}</span>
                  <span className="text-xs text-muted">
                    {c.itemCount} item{c.itemCount === 1 ? "" : "s"} · unit: {c.unit}
                  </span>
                </div>
                <IconChevronRight size={18} className="mt-1 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-muted">Total in stock</span>
                  <span className="num font-display text-[26px] font-semibold tracking-tight">
                    {qty(c.totalStock)} <span className="text-base font-medium text-muted">{c.unit}</span>
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="num text-sm text-muted">{money(c.value)}</span>
                  {c.low > 0 && <span className="chip bg-amber-chip text-amber-text">{c.low} low</span>}
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
