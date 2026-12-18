import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money, num } from "@/lib/money";
import { IconBox, IconDollar, IconPlus, IconTrend } from "@/components/icons";

export const dynamic = "force-dynamic";

const DAY = 86400000;
const RANGES = [
  { key: "7d", label: "7D", days: 7 },
  { key: "30d", label: "30D", days: 30 },
  { key: "90d", label: "90D", days: 90 },
  { key: "1y", label: "Year", days: 365 },
] as const;

type SaleLite = { quantity: number; unitPrice: number; cogsPerUnit: number };

function totals(sales: SaleLite[]) {
  const revenue = sales.reduce((s, x) => s + x.quantity * x.unitPrice, 0);
  const cogs = sales.reduce((s, x) => s + x.quantity * x.cogsPerUnit, 0);
  return { revenue, cogs, profit: revenue - cogs };
}

function change(now: number, before: number): number | null {
  if (before <= 0) return null;
  return ((now - before) / before) * 100;
}

function timeAgo(d: Date) {
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const range = RANGES.find((r) => r.key === sp.range) ?? RANGES[1];

  const now = new Date();
  const start = new Date(now.getTime() - range.days * DAY);
  const prevStart = new Date(start.getTime() - range.days * DAY);
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  const chartStart = new Date(today.getTime() - 13 * DAY);

  const select = { quantity: true, unitPrice: true, cogsPerUnit: true } as const;
  const [current, previous, chartSales, lowStock, recent] = await Promise.all([
    prisma.sale.findMany({ where: { userId: user.id, soldAt: { gte: start } }, select }),
    prisma.sale.findMany({ where: { userId: user.id, soldAt: { gte: prevStart, lt: start } }, select }),
    prisma.sale.findMany({ where: { userId: user.id, soldAt: { gte: chartStart } }, select: { ...select, soldAt: true } }),
    prisma.item.findMany({
      where: { userId: user.id, lowStockAt: { not: null }, stock: { lte: prisma.item.fields.lowStockAt } },
      include: { category: true },
      orderBy: { stock: "asc" },
      take: 5,
    }),
    prisma.sale.findMany({
      where: { userId: user.id },
      orderBy: { soldAt: "desc" },
      include: { production: { include: { recipe: true } }, item: true },
      take: 5,
    }),
  ]);

  const cur = totals(current);
  const prev = totals(previous);
  const margin = cur.revenue > 0 ? (cur.profit / cur.revenue) * 100 : 0;
  const revChange = change(cur.revenue, prev.revenue);
  const profitChange = change(cur.profit, prev.profit);

  // Last 14 days, one bar per day (UTC days).
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(chartStart.getTime() + i * DAY);
    return { date: d, revenue: 0, cogs: 0 };
  });
  for (const s of chartSales) {
    const idx = Math.floor((s.soldAt.getTime() - chartStart.getTime()) / DAY);
    if (idx >= 0 && idx < 14) {
      days[idx].revenue += s.quantity * s.unitPrice;
      days[idx].cogs += s.quantity * s.cogsPerUnit;
    }
  }
  const maxRev = Math.max(1, ...days.map((d) => Math.max(d.revenue, d.cogs)));
  const fmtDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">
            {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </span>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Date range" className="segmented">
            {RANGES.map((r) => (
              <Link
                key={r.key}
                href={r.key === "30d" ? "/" : `/?range=${r.key}`}
                aria-current={r.key === range.key ? "true" : undefined}
                className={`segment flex items-center ${r.key === range.key ? "segment-on" : ""}`}
              >
                {r.label}
              </Link>
            ))}
          </nav>
          <Link href="/sales" className="btn-primary">
            <IconPlus size={16} /> Record sale
          </Link>
        </div>
      </header>

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue" value={money(cur.revenue)} icon={<IconDollar size={16} />} tone="accent"
             foot={<Delta value={revChange} days={range.days} />} />
        <Kpi label="Cost of goods" value={money(cur.cogs)} icon={<IconBox size={16} />} tone="amber"
             foot={<span className="text-xs text-muted">{cur.revenue > 0 ? `${num((cur.cogs / cur.revenue) * 100, 1)}% of revenue` : "No sales yet"}</span>} />
        <Kpi label="Net income" value={money(cur.profit)} icon={<IconTrend size={16} />} tone="accent"
             foot={<Delta value={profitChange} days={range.days} />} />
        <div className="card-dark flex flex-col gap-3 p-5">
          <span className="text-[13px] font-medium text-ink-soft">Margin</span>
          <span className="num font-display text-[30px] font-semibold tracking-tight">{num(margin, 1)}%</span>
          <div className="h-2 overflow-hidden rounded-full bg-ink-line">
            <div className="h-full rounded-full bg-accent-bright" style={{ width: `${Math.max(0, Math.min(100, margin))}%` }} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card card-pad flex min-w-0 flex-col gap-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="card-title">Revenue, last 14 days</h2>
            <div className="flex gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />Profit</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-accent-pale" />Cost of goods</span>
            </div>
          </div>
          <div
            role="img"
            aria-label="Daily revenue for the last 14 days, split into cost of goods and profit"
            className="flex h-[200px] items-end gap-1.5 border-b border-sand-line pt-2 sm:gap-2"
          >
            {days.map((d) => {
              const profit = Math.max(0, d.revenue - d.cogs);
              const costH = (Math.min(d.cogs, d.revenue || d.cogs) / maxRev) * 100;
              const profitH = (profit / maxRev) * 100;
              return (
                <div
                  key={d.date.toISOString()}
                  title={`${fmtDay(d.date)}: ${money(d.revenue)} revenue, ${money(d.revenue - d.cogs)} profit`}
                  className="flex h-full flex-1 flex-col justify-end gap-0.5"
                >
                  {profitH > 0 && <div className="rounded-t bg-accent" style={{ height: `${profitH}%` }} />}
                  {costH > 0 && <div className={`bg-accent-pale ${profitH > 0 ? "rounded-b-sm" : "rounded-t rounded-b-sm"}`} style={{ height: `${costH}%` }} />}
                  {d.revenue === 0 && <div className="h-0.5 rounded bg-sand-line" />}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-muted">
            <span>{fmtDay(days[0].date)}</span>
            <span>{fmtDay(days[7].date)}</span>
            <span>Today</span>
          </div>
        </div>

        <div className="card card-pad flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="card-title">Running low</h2>
            {lowStock.length > 0 && (
              <span className="chip bg-amber-chip text-amber-text">
                {lowStock.length} item{lowStock.length === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing is below its alert level. Set a low-stock alert on items in Inventory to see them here.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {lowStock.map((it) => {
                const pct = it.lowStockAt ? Math.max(4, Math.min(100, (it.stock / it.lowStockAt) * 100)) : 0;
                return (
                  <li key={it.id} className="flex flex-col gap-2">
                    <div className="flex justify-between gap-2 text-sm">
                      <Link href={`/inventory/${it.categoryId}`} className="truncate font-medium hover:text-accent">{it.name}</Link>
                      <span className="num shrink-0 text-muted">{num(it.stock, it.stock % 1 ? 1 : 0)} {it.category.unit} left</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-sand-soft">
                      <div className="h-full rounded-full bg-amber-bar" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/inventory" className="link mt-auto">Go to inventory →</Link>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="card-title">Recent sales</h2>
          <Link href="/sales" className="link">View all →</Link>
        </div>
        <div className="table-wrap">
          <table className="tbl min-w-[640px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "30%" }}>Product</th>
                <th scope="col" style={{ width: "16%" }}>Source</th>
                <th scope="col" style={{ width: "10%" }} className="!text-right">Qty</th>
                <th scope="col" style={{ width: "15%" }} className="!text-right">Revenue</th>
                <th scope="col" style={{ width: "14%" }} className="!text-right">Profit</th>
                <th scope="col" style={{ width: "15%" }} className="!text-right">When</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr><td colSpan={6} className="empty-row">No sales yet. <Link href="/sales" className="link">Record your first sale</Link>.</td></tr>
              )}
              {recent.map((s) => {
                const rev = s.quantity * s.unitPrice;
                const profit = rev - s.quantity * s.cogsPerUnit;
                return (
                  <tr key={s.id}>
                    <th scope="row">{s.production?.recipe.name ?? s.item?.name ?? "—"}</th>
                    <td><span className={s.productionId ? "chip-produced" : "chip-inventory"}>{s.productionId ? "Produced" : "Inventory"}</span></td>
                    <td className="num !text-right">{s.quantity}</td>
                    <td className="num !text-right">{money(rev)}</td>
                    <td className={`num !text-right font-medium ${profit < 0 ? "text-loss" : "text-accent-dark"}`}>{signedMoney(profit)}</td>
                    <td className="!text-right text-muted">{timeAgo(s.soldAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function signedMoney(n: number) {
  return (n < 0 ? "−" : "+") + money(Math.abs(n));
}

function Kpi({ label, value, icon, tone, foot }: {
  label: string; value: string; icon: React.ReactNode; tone: "accent" | "amber"; foot: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone === "accent" ? "bg-accent-light text-accent" : "bg-amber-chip text-[#A35A07]"}`}>
          {icon}
        </span>
      </div>
      <span className="num font-display text-[30px] font-semibold tracking-tight">{value}</span>
      {foot}
    </div>
  );
}

function Delta({ value, days }: { value: number | null; days: number }) {
  const period = days === 365 ? "previous year" : `previous ${days} days`;
  if (value === null) return <span className="text-xs text-muted">No data for the {period}</span>;
  const up = value >= 0;
  return (
    <span className={`text-xs font-medium ${up ? "text-accent-dark" : "text-loss"}`}>
      {up ? "▲" : "▼"} {num(Math.abs(value), 1)}% <span className="font-normal text-muted">vs {period}</span>
    </span>
  );
}
