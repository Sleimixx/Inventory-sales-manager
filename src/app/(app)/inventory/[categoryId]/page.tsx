import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import AddItemForm from "../AddItemForm";
import ItemRow from "../ItemRow";
import CategorySettings from "../CategorySettings";
import { money, num } from "@/lib/money";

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

      <AddItemForm categoryId={category.id} unit={category.unit} />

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
              {category.items.map((it) => (
                <ItemRow
                  key={it.id}
                  unit={category.unit}
                  item={{ id: it.id, name: it.name, stock: it.stock, unitCost: it.unitCost, lowStockAt: it.lowStockAt }}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <CategorySettings category={{ id: category.id, name: category.name, unit: category.unit }} />
    </div>
  );
}
