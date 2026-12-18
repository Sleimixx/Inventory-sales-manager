import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import RecipeFormFields, { type ExistingRecipe } from "./RecipeFormFields";

export default async function RecipeForm({ existing }: { existing?: ExistingRecipe }) {
  const user = await requireUser();
  const categories = await prisma.category.findMany({
    where: { userId: user.id },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { items: { orderBy: { name: "asc" } } },
  });

  const totalItems = categories.reduce((s, c) => s + c.items.length, 0);
  if (totalItems === 0) {
    return (
      <p className="card card-pad text-sm text-muted">
        Add at least one item in <Link href="/inventory" className="link">Inventory</Link> first.
      </p>
    );
  }

  const data = categories.map((c) => ({
    id: c.id,
    name: c.name,
    unit: c.unit,
    items: c.items.map((it) => ({ id: it.id, name: it.name })),
  }));

  return <RecipeFormFields categories={data} existing={existing} />;
}
