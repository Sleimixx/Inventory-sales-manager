import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProduceForm from "./ProduceForm";
import { money } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function ProducePage() {
  const user = await requireUser();
  const [recipes, runs] = await Promise.all([
    prisma.recipe.findMany({ where: { userId: user.id }, orderBy: [{ name: "asc" }] }),
    prisma.productionRun.findMany({
      where: { userId: user.id },
      orderBy: { producedAt: "desc" },
      include: { recipe: true, sales: { select: { quantity: true } } },
      take: 25,
    }),
  ]);

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">Turn recipes into sellable stock</span>
          <h1 className="page-title">Produce</h1>
        </div>
      </header>

      <ProduceForm recipes={recipes.map((r) => ({ id: r.id, name: r.name }))} />

      <section className="card overflow-hidden">
        <div className="px-6 py-5"><h2 className="card-title">Recent runs</h2></div>
        <div className="table-wrap">
          <table className="tbl min-w-[640px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "22%" }}>Date</th>
                <th scope="col" style={{ width: "26%" }}>Recipe</th>
                <th scope="col" style={{ width: "10%" }} className="!text-right">Made</th>
                <th scope="col" style={{ width: "10%" }} className="!text-right">Sold</th>
                <th scope="col" style={{ width: "16%" }}>Available</th>
                <th scope="col" style={{ width: "16%" }} className="!text-right">Cost / unit</th>
              </tr>
            </thead>
            <tbody>
              {runs.length === 0 && <tr><td colSpan={6} className="empty-row">No production yet.</td></tr>}
              {runs.map((r) => {
                const sold = r.sales.reduce((s, x) => s + x.quantity, 0);
                const avail = r.quantity - sold;
                const pct = r.quantity > 0 ? (avail / r.quantity) * 100 : 0;
                return (
                  <tr key={r.id}>
                    <td className="text-muted">
                      {new Date(r.producedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
                    </td>
                    <th scope="row">{r.recipe.name}</th>
                    <td className="num !text-right">{r.quantity}</td>
                    <td className="num !text-right">{sold}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="num w-8 text-right font-medium">{avail}</span>
                        <div className="h-1.5 flex-1 rounded-full bg-sand-soft">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="num !text-right">{money(r.cogsPerUnit)}</td>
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
