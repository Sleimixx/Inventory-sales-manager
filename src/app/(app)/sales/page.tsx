import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money, num } from "@/lib/money";
import InvoiceButton from "./InvoiceButton";
import DeleteSaleButton from "./DeleteSaleButton";
import ExportCsvButton, { type CsvRow } from "./ExportCsvButton";
import { NewSaleForm, type ItemGroup, type RunOption } from "./SaleForms";
import { IconSearch } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const q = ((await searchParams).q ?? "").trim();

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [runs, items, sales, month] = await Promise.all([
    prisma.productionRun.findMany({
      where: { userId: user.id },
      orderBy: { producedAt: "desc" },
      include: { recipe: true, sales: { select: { quantity: true } } },
    }),
    prisma.item.findMany({
      where: { userId: user.id, stock: { gt: 0 } },
      orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
      include: { category: true },
    }),
    prisma.sale.findMany({
      where: {
        userId: user.id,
        ...(q
          ? {
              OR: [
                { production: { recipe: { name: { contains: q, mode: "insensitive" } } } },
                { item: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { soldAt: "desc" },
      include: { production: { include: { recipe: true } }, item: true },
      take: 50,
    }),
    prisma.sale.findMany({
      where: { userId: user.id, soldAt: { gte: monthStart } },
      select: { quantity: true, unitPrice: true },
    }),
  ]);

  const monthRevenue = month.reduce((s, x) => s + x.quantity * x.unitPrice, 0);

  const runOptions: RunOption[] = runs
    .map((r) => ({ r, avail: r.quantity - r.sales.reduce((s, x) => s + x.quantity, 0) }))
    .filter(({ avail }) => avail > 0)
    .map(({ r, avail }) => ({
      id: r.id,
      price: r.recipe.salePrice,
      cogs: r.cogsPerUnit,
      avail,
      label: `${r.recipe.name} · run of ${new Date(r.producedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${avail} available`,
    }));

  // Group in-stock items by category (already ordered by category, then name).
  const itemGroups: ItemGroup[] = [];
  for (const it of items) {
    const opt = {
      id: it.id,
      label: `${it.name} · ${num(it.stock)} ${it.category.unit} in stock`,
      cogs: it.unitCost,
      stock: it.stock,
      unit: it.category.unit,
    };
    const group = itemGroups.find((g) => g.category === it.category.name);
    if (group) group.items.push(opt);
    else itemGroups.push({ category: it.category.name, items: [opt] });
  }

  const rows = sales.map((s) => {
    const revenue = s.unitPrice * s.quantity;
    const cogs = s.cogsPerUnit * s.quantity;
    return {
      s,
      productName: s.production?.recipe.name ?? s.item?.name ?? "—",
      produced: Boolean(s.productionId),
      revenue,
      cogs,
      profit: revenue - cogs,
    };
  });

  const csv: CsvRow[] = rows.map((r) => ({
    date: r.s.soldAt.toISOString(),
    product: r.productName,
    source: r.produced ? "Produced" : "Inventory",
    quantity: r.s.quantity,
    unitPrice: r.s.unitPrice,
    revenue: r.revenue,
    cogs: r.cogs,
    profit: r.profit,
  }));

  const shopName = user.shopName || user.username;

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">
            {month.length} sale{month.length === 1 ? "" : "s"} this month · {money(monthRevenue)}
          </span>
          <h1 className="page-title">Sales</h1>
        </div>
        <form role="search" className="flex h-11 w-full max-w-[280px] items-center gap-2 rounded-[10px] border border-sand-line bg-white px-3.5 text-muted focus-within:border-accent">
          <IconSearch size={16} />
          <label htmlFor="sales-search" className="sr-only">Search sales</label>
          <input
            id="sales-search"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search sales"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
          />
        </form>
      </header>

      <NewSaleForm runs={runOptions} groups={itemGroups} />

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
          <h2 className="card-title">{q ? `Sales matching “${q}”` : "Recent sales"}</h2>
          <ExportCsvButton rows={csv} />
        </div>
        <div className="table-wrap">
          <table className="tbl min-w-[760px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "25%" }}>Product</th>
                <th scope="col" style={{ width: "13%" }}>Source</th>
                <th scope="col" style={{ width: "7%" }} className="!text-right">Qty</th>
                <th scope="col" style={{ width: "11%" }} className="!text-right">Unit price</th>
                <th scope="col" style={{ width: "11%" }} className="!text-right">Revenue</th>
                <th scope="col" style={{ width: "11%" }} className="!text-right">Profit</th>
                <th scope="col" style={{ width: "13%" }}>Date</th>
                <th scope="col" style={{ width: "9%" }}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8} className="empty-row">{q ? "No sales match your search." : "No sales yet."}</td></tr>
              )}
              {rows.map(({ s, productName, produced, revenue, profit }) => (
                <tr key={s.id}>
                  <th scope="row">{productName}</th>
                  <td><span className={produced ? "chip-produced" : "chip-inventory"}>{produced ? "Produced" : "Inventory"}</span></td>
                  <td className="num !text-right">{s.quantity}</td>
                  <td className="num !text-right">{money(s.unitPrice)}</td>
                  <td className="num !text-right">{money(revenue)}</td>
                  <td className={`num !text-right font-medium ${profit < 0 ? "text-loss" : "text-accent-dark"}`}>
                    {profit < 0 ? "−" : "+"}{money(Math.abs(profit))}
                  </td>
                  <td className="text-muted">
                    {new Date(s.soldAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
                  </td>
                  <td className="!py-2">
                    <div className="flex justify-end gap-1">
                      <InvoiceButton
                        sale={{
                          id: s.id,
                          productName,
                          quantity: s.quantity,
                          unitPrice: s.unitPrice,
                          cogsPerUnit: s.cogsPerUnit,
                          soldAt: s.soldAt.toISOString(),
                        }}
                        shopName={shopName}
                      />
                      <DeleteSaleButton saleId={s.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
