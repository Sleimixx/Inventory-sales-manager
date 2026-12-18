import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money, num } from "@/lib/money";
import DownloadReportButton from "./DownloadReportButton";

export const dynamic = "force-dynamic";

const DAY = 86400000;

function parseDay(s?: string): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return isNaN(d.getTime()) ? null : d;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const from = parseDay(sp.from) ?? new Date(today.getTime() - 30 * DAY);
  const to   = parseDay(sp.to)   ?? today;
  const toExclusive = new Date(to.getTime() + DAY); // include the whole "To" day

  const [sales, runs] = await Promise.all([
    prisma.sale.findMany({
      where: { userId: user.id, soldAt: { gte: from, lt: toExclusive } },
    }),
    prisma.productionRun.findMany({
      where: { userId: user.id, producedAt: { gte: from, lt: toExclusive } },
    }),
  ]);

  const revenue = sales.reduce((s, x) => s + x.quantity * x.unitPrice, 0);
  const cogs    = sales.reduce((s, x) => s + x.quantity * x.cogsPerUnit, 0);
  const profit  = revenue - cogs;
  const margin  = revenue > 0 ? (profit / revenue) * 100 : 0;
  const produced = runs.reduce((s, r) => s + r.quantity, 0);
  const soldQty  = sales.reduce((s, x) => s + x.quantity, 0);
  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">Totals for any date range</span>
          <h1 className="page-title">Reports</h1>
        </div>
      </header>

      <form className="card card-pad flex flex-wrap items-end gap-3">
        <label className="field">
          From
          <input name="from" type="date" defaultValue={fromStr} className="input" />
        </label>
        <label className="field">
          To
          <input name="to" type="date" defaultValue={toStr} className="input" />
        </label>
        <button className="btn-primary">Apply</button>
        <div className="ml-auto">
          <DownloadReportButton
            data={{ from: fromStr, to: toStr, produced, sold: soldQty, revenue, cogs, profit, margin, shopName: user.shopName || user.username }}
          />
        </div>
      </form>

      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Produced" value={num(produced)} sub="units made" />
        <Stat label="Sold" value={num(soldQty)} sub="units sold" />
        <Stat label="Revenue" value={money(revenue)} sub={`${money(cogs)} cost of goods`} />
        <div className="card-dark flex flex-col gap-2 p-5">
          <span className="text-[13px] font-medium text-ink-soft">Net income</span>
          <span className={`num font-display text-[28px] font-semibold tracking-tight ${profit < 0 ? "text-[#F97066]" : ""}`}>
            {profit < 0 ? "−" : ""}{money(Math.abs(profit))}
          </span>
          <span className="text-xs text-ink-soft">{num(margin, 1)}% margin</span>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card flex flex-col gap-2 p-5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className="num font-display text-[28px] font-semibold tracking-tight">{value}</span>
      <span className="text-xs text-muted">{sub}</span>
    </div>
  );
}
