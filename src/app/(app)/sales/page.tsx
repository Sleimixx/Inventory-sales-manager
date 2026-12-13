import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money, num } from "@/lib/money";
import InvoiceButton from "./InvoiceButton";
import DeleteSaleButton from "./DeleteSaleButton";
import { ProductionSaleForm, ItemSaleForm, type ItemGroup } from "./SaleForms";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const user = await requireUser();
  const [runs, items, sales] = await Promise.all([
    prisma.productionRun.findMany({
      where: { userId: user.id },
      orderBy: { producedAt: "desc" },
      include: { recipe: true, sales: true },
    }),
    prisma.item.findMany({
      where: { userId: user.id, stock: { gt: 0 } },
      orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
      include: { category: true },
    }),
    prisma.sale.findMany({
      where: { userId: user.id },
      orderBy: { soldAt: "desc" },
      include: {
        production: { include: { recipe: true } },
        item: true,
      },
      take: 50,
    }),
  ]);

  const runOptions = runs
    .map((r) => ({ ...r, sold: r.sales.reduce((s, x) => s + x.quantity, 0) }))
    .filter((r) => r.quantity - r.sold > 0)
    .map((r) => ({
      id: r.id,
      price: r.recipe.salePrice,
      label: `${r.recipe.name} (${r.quantity - r.sold} avail) — ${new Date(r.producedAt).toLocaleDateString()}`,
    }));

  // Group in-stock items by category (the query already orders them by
  // category sortOrder, then item name), so the dropdown is sorted and
  // grouped under category headings.
  const itemGroups: ItemGroup[] = [];
  for (const it of items) {
    const label = `${it.name} (${num(it.stock)} ${it.category.unit} in stock)`;
    const group = itemGroups.find((g) => g.category === it.category.name);
    if (group) group.items.push({ id: it.id, label });
    else itemGroups.push({ category: it.category.name, items: [{ id: it.id, label }] });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Sales</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Sell produced stock (from a recipe production run) */}
        <div className="rounded border bg-white p-4">
          <h2 className="text-sm font-medium mb-2">Sell produced stock</h2>
          <ProductionSaleForm runs={runOptions} />
        </div>

        {/* Sell an inventory item directly */}
        <div className="rounded border bg-white p-4">
          <h2 className="text-sm font-medium mb-2">Sell an inventory item</h2>
          <ItemSaleForm groups={itemGroups} />
        </div>
      </div>

      <div>
        <h2 className="text-lg font-medium mb-2">Recent sales</h2>
        <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white border rounded min-w-[44rem]">
          <thead className="text-left text-gray-600 border-b">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Product</th>
              <th className="p-3">Source</th>
              <th className="p-3">Qty</th>
              <th className="p-3">Unit price</th>
              <th className="p-3">Revenue</th>
              <th className="p-3">COGS</th>
              <th className="p-3">Profit</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 && <tr><td colSpan={9} className="p-3 text-gray-500">No sales yet.</td></tr>}
            {sales.map((s) => {
              const rev = s.unitPrice * s.quantity;
              const cogs = s.cogsPerUnit * s.quantity;
              const productName = s.production?.recipe.name ?? s.item?.name ?? "—";
              const source = s.productionId ? "Produced" : "Inventory";
              return (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="p-3">{new Date(s.soldAt).toLocaleString()}</td>
                  <td className="p-3">{productName}</td>
                  <td className="p-3">
                    <span className={`inline-block rounded px-2 py-0.5 text-xs ${source === "Produced" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                      {source}
                    </span>
                  </td>
                  <td className="p-3">{s.quantity}</td>
                  <td className="p-3">{money(s.unitPrice)}</td>
                  <td className="p-3">{money(rev)}</td>
                  <td className="p-3">{money(cogs)}</td>
                  <td className={`p-3 ${rev - cogs < 0 ? "text-red-600" : ""}`}>{money(rev - cogs)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <InvoiceButton
                        sale={{
                          id: s.id,
                          productName,
                          quantity: s.quantity,
                          unitPrice: s.unitPrice,
                          cogsPerUnit: s.cogsPerUnit,
                          soldAt: s.soldAt.toISOString(),
                        }}
                        shopName={user.shopName || user.username}
                      />
                      <DeleteSaleButton saleId={s.id} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
