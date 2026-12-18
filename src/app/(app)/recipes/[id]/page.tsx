import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import RecipeForm from "../RecipeForm";
import { computeCogsForRecipe } from "@/lib/cogs";
import { money } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function EditRecipePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const r = await prisma.recipe.findFirst({
    where: { id, userId: user.id },
    include: { items: true },
  });
  if (!r) return notFound();
  const cost = await computeCogsForRecipe(user.id, r.id);

  return (
    <div className="page">
      <header className="page-head">
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="eyebrow"><Link href="/recipes" className="hover:text-accent">Recipes</Link> / {r.name}</nav>
          <h1 className="page-title">Edit recipe</h1>
        </div>
        <div className="card flex flex-col px-4 py-2.5">
          <span className="text-xs font-medium text-muted">Material cost per unit</span>
          <span className="num font-display text-xl font-semibold">{money(cost)}</span>
        </div>
      </header>
      <RecipeForm
        existing={{
          id: r.id,
          name: r.name,
          salePrice: r.salePrice,
          notes: r.notes,
          items: r.items.map((x) => ({ itemId: x.itemId, qty: x.qty })),
        }}
      />
    </div>
  );
}
