import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { upsertRecipe } from "./actions";
import Link from "next/link";

type Existing = {
  id: string;
  name: string;
  salePrice: number;
  notes: string | null;
  items: { itemId: string; qty: number }[];
} | null;

export default async function RecipeForm({ existing }: { existing?: Existing }) {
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

  const qtyMap = new Map((existing?.items ?? []).map((x) => [x.itemId, x.qty]));

  return (
    <form action={upsertRecipe} className="flex max-w-3xl flex-col gap-4">
      {existing?.id && <input type="hidden" name="id" value={existing.id} />}

      <div className="card card-pad grid gap-4 sm:grid-cols-2">
        <label className="field">
          Name
          <input name="name" required defaultValue={existing?.name ?? ""} className="input" />
        </label>
        <label className="field">
          Sale price ($)
          <input name="salePrice" type="number" min="0" step="0.01" defaultValue={existing?.salePrice ?? 0} className="input num" />
        </label>
      </div>

      {categories.map((c) => (
        c.items.length === 0 ? null : (
          <fieldset key={c.id} className="card card-pad">
            <legend className="sr-only">{c.name}</legend>
            <div className="mb-3 flex items-baseline justify-between gap-2" aria-hidden="true">
              <span className="card-title">{c.name}</span>
              <span className="text-xs text-muted">{c.unit} per unit produced</span>
            </div>
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {c.items.map((it) => (
                <label key={it.id} className="flex items-center justify-between gap-3 border-b border-sand-soft py-1.5 text-sm">
                  <span>{it.name}</span>
                  <input
                    name={`item_${it.id}`}
                    type="number" step="0.01" min="0"
                    defaultValue={qtyMap.get(it.id) ?? ""}
                    className="input num !h-9 w-24"
                    placeholder={c.unit}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        )
      ))}

      <label className="card card-pad field">
        Notes
        <textarea name="notes" defaultValue={existing?.notes ?? ""} rows={3} className="textarea" />
      </label>

      <div><button className="btn-primary">Save recipe</button></div>
    </form>
  );
}
