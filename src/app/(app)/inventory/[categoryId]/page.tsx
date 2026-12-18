import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createItem, updateItem, deleteItem, updateCategory, deleteCategory } from "../actions";
import { money, num } from "@/lib/money";
import { IconPlus, IconTrash } from "@/components/icons";

export const dynamic = "force-dynamic";

function qty(n: number) {
  return num(n, Number.isInteger(n) ? 0 : 2);
}

export default async function CategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const user = await requireUser();
  const { categoryId } = await params;
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId: user.id },
    include: { items: { orderBy: { name: "asc" } } },
  });
  if (!category) return notFound();

  const totalStock = category.items.reduce((s, it) => s + it.stock, 0);
  const totalValue = category.items.reduce((s, it) => s + it.stock * it.unitCost, 0);

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="eyebrow">
            <Link href="/inventory" className="hover:text-accent">Inventory</Link> / {category.name}
          </nav>
          <h1 className="page-title">{category.name}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="card flex flex-col px-4 py-2.5">
            <span className="text-xs font-medium text-muted">Total in stock</span>
            <span className="num font-display text-xl font-semibold">{qty(totalStock)} {category.unit}</span>
          </div>
          <div className="card flex flex-col px-4 py-2.5">
            <span className="text-xs font-medium text-muted">Stock value</span>
            <span className="num font-display text-xl font-semibold">{money(totalValue)}</span>
          </div>
        </div>
      </header>

      <form action={createItem} className="card card-pad flex flex-wrap items-end gap-3">
        <h2 className="card-title w-full">Add item</h2>
        <input type="hidden" name="categoryId" value={category.id} />
        <label className="field min-w-[180px] flex-1">
          Name
          <input name="name" required placeholder="Item name" className="input" />
        </label>
        <label className="field w-32">
          Cost per {category.unit} ($)
          <input name="unitCost" type="number" min="0" step="0.01" placeholder="0.00" className="input num" />
        </label>
        <label className="field w-36">
          Starting stock ({category.unit})
          <input name="stock" type="number" min="0" step="0.01" placeholder="0" className="input num" />
        </label>
        <label className="field w-36">
          Alert below ({category.unit})
          <input name="lowStockAt" type="number" min="0" step="0.01" placeholder="Optional" className="input num" />
        </label>
        <button className="btn-primary"><IconPlus size={16} /> Add</button>
      </form>

      <section className="card overflow-hidden">
        <div className="table-wrap">
          <table className="tbl min-w-[760px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "26%" }}>Item</th>
                <th scope="col" style={{ width: "14%" }} className="!text-right">In stock</th>
                <th scope="col" style={{ width: "12%" }} className="!text-right">Cost / {category.unit}</th>
                <th scope="col" style={{ width: "42%" }}>Update cost · Restock · Alert level</th>
                <th scope="col" style={{ width: "6%" }}><span className="sr-only">Delete</span></th>
              </tr>
            </thead>
            <tbody>
              {category.items.length === 0 && (
                <tr><td colSpan={5} className="empty-row">No items yet. Add one above.</td></tr>
              )}
              {category.items.map((it) => {
                const low = it.lowStockAt !== null && it.stock <= it.lowStockAt;
                return (
                  <tr key={it.id}>
                    <th scope="row">
                      <span className="flex items-center gap-2">
                        {it.name}
                        {low && <span className="chip bg-amber-chip text-amber-text">Low</span>}
                      </span>
                    </th>
                    <td className={`num !text-right ${low ? "font-medium text-amber-text" : ""}`}>{qty(it.stock)} {category.unit}</td>
                    <td className="num !text-right">{money(it.unitCost)}</td>
                    <td className="!py-2">
                      <form action={updateItem} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={it.id} />
                        <label className="sr-only" htmlFor={`cost-${it.id}`}>Cost per {category.unit}</label>
                        <input id={`cost-${it.id}`} name="unitCost" type="number" min="0" step="0.01" defaultValue={it.unitCost}
                          title={`Cost per ${category.unit}. With a restock, this is the new batch's price.`}
                          className="input num !h-9 w-24" />
                        <label className="sr-only" htmlFor={`add-${it.id}`}>Add stock</label>
                        <input id={`add-${it.id}`} name="addStock" type="number" step="0.01" placeholder={`+ ${category.unit}`}
                          className="input num !h-9 w-24" />
                        <label className="sr-only" htmlFor={`low-${it.id}`}>Alert below</label>
                        <input id={`low-${it.id}`} name="lowStockAt" type="number" min="0" step="0.01" defaultValue={it.lowStockAt ?? ""}
                          placeholder="Alert" title={`Show as running low at or below this many ${category.unit}`}
                          className="input num !h-9 w-20" />
                        <button className="btn-primary !h-9 px-3.5 text-[13px]">Save</button>
                      </form>
                    </td>
                    <td className="!py-2">
                      <form action={deleteItem} className="flex justify-end">
                        <input type="hidden" name="id" value={it.id} />
                        <button title="Delete item" aria-label={`Delete ${it.name}`} className="icon-btn hover:bg-red-50 hover:text-loss">
                          <IconTrash size={17} />
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card card-pad flex flex-wrap items-end justify-between gap-4">
        <form action={updateCategory} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="id" value={category.id} />
          <label className="field">
            Category name
            <input name="name" defaultValue={category.name} className="input w-56" />
          </label>
          <label className="field">
            Unit
            <input name="unit" defaultValue={category.unit} className="input w-28" />
          </label>
          <button className="btn-secondary">Save changes</button>
        </form>
        <form action={deleteCategory}>
          <input type="hidden" name="id" value={category.id} />
          <button className="btn-danger" title="Only possible once the category has no items">
            <IconTrash size={16} /> Delete category
          </button>
        </form>
      </section>
    </div>
  );
}
