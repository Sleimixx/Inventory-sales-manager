import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { computeCogsForRecipe } from "@/lib/cogs";
import { money } from "@/lib/money";
import { deleteRecipe } from "./actions";
import { IconPlus } from "@/components/icons";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const user = await requireUser();
  const recipes = await prisma.recipe.findMany({
    where: { userId: user.id },
    orderBy: [{ name: "asc" }],
    include: { _count: { select: { items: true } } },
  });

  const costs = await Promise.all(recipes.map((r) => computeCogsForRecipe(user.id, r.id)));

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">What goes into each product, and what it costs</span>
          <h1 className="page-title">Recipes</h1>
        </div>
        <Link href="/recipes/new" className="btn-primary"><IconPlus size={16} /> New recipe</Link>
      </header>

      <section className="card overflow-hidden">
        <div className="table-wrap">
          <table className="tbl min-w-[640px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "32%" }}>Recipe</th>
                <th scope="col" style={{ width: "10%" }} className="!text-right">Items</th>
                <th scope="col" style={{ width: "15%" }} className="!text-right">Sale price</th>
                <th scope="col" style={{ width: "15%" }} className="!text-right">Material cost</th>
                <th scope="col" style={{ width: "20%" }}>Margin</th>
                <th scope="col" style={{ width: "8%" }}><span className="sr-only">Delete</span></th>
              </tr>
            </thead>
            <tbody>
              {recipes.length === 0 && (
                <tr><td colSpan={6} className="empty-row">No recipes yet. <Link href="/recipes/new" className="link">Create one</Link>.</td></tr>
              )}
              {recipes.map((r, i) => {
                const cost = costs[i];
                const margin = r.salePrice > 0 ? ((r.salePrice - cost) / r.salePrice) * 100 : 0;
                return (
                  <tr key={r.id}>
                    <th scope="row">
                      <Link className="hover:text-accent" href={`/recipes/${r.id}`}>{r.name}</Link>
                    </th>
                    <td className="num !text-right">{r._count.items}</td>
                    <td className="num !text-right">{money(r.salePrice)}</td>
                    <td className="num !text-right">{money(cost)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className={`num w-14 text-right font-medium ${margin < 0 ? "text-loss" : "text-accent-dark"}`}>{margin.toFixed(1)}%</span>
                        <div className="h-1.5 flex-1 rounded-full bg-sand-soft">
                          <div className={`h-full rounded-full ${margin < 0 ? "bg-loss" : "bg-accent"}`} style={{ width: `${Math.min(100, Math.abs(margin))}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="!py-2">
                      <div className="flex justify-end">
                        <ConfirmDeleteButton
                          action={deleteRecipe}
                          name="id"
                          value={r.id}
                          label={`Delete ${r.name}`}
                          confirm={`Delete "${r.name}"? This can't be undone.`}
                        />
                      </div>
                    </td>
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
