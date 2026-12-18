"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { UserError, nonNeg, optNonNeg, type FormState } from "@/lib/form";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : fallback;
}

function fail(scope: string, e: unknown, generic: string): FormState {
  if (e instanceof UserError) return { error: e.message };
  console.error(`${scope} failed`, e);
  return { error: generic };
}

// ---------- Categories ----------

export async function createCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    const name = String(formData.get("name") || "").trim();
    const unit = String(formData.get("unit") || "pcs").trim() || "pcs";
    if (!name) throw new UserError("Give the category a name.");
    await prisma.category.create({ data: { userId: user.id, name, unit } });
  } catch (e) {
    return fail("createCategory", e, "We couldn't add the category. Please try again.");
  }
  revalidatePath("/inventory");
  return { ok: true };
}

export async function updateCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  let id = "";
  try {
    id = String(formData.get("id") || "");
    const name = String(formData.get("name") || "").trim();
    const unit = String(formData.get("unit") || "pcs").trim() || "pcs";
    if (!name) throw new UserError("Name can't be empty.");
    const existing = await prisma.category.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new UserError("Category not found.");
    await prisma.category.update({ where: { id: existing.id }, data: { name, unit } });
  } catch (e) {
    return fail("updateCategory", e, "We couldn't save the category. Please try again.");
  }
  revalidatePath("/inventory");
  revalidatePath(`/inventory/${id}`);
  return { ok: true };
}

export async function deleteCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    const id = String(formData.get("id") || "");
    const existing = await prisma.category.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new UserError("Category not found.");
    const itemCount = await prisma.item.count({ where: { categoryId: existing.id } });
    if (itemCount > 0) throw new UserError("This category still has items. Delete or move them first.");
    await prisma.category.delete({ where: { id: existing.id } });
  } catch (e) {
    return fail("deleteCategory", e, "We couldn't delete the category. Please try again.");
  }
  revalidatePath("/inventory");
  redirect("/inventory");
}

// ---------- Items ----------

export async function createItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  let categoryId = "";
  try {
    categoryId = String(formData.get("categoryId") || "");
    const name = String(formData.get("name") || "").trim();
    if (!name) throw new UserError("Give the item a name.");
    const category = await prisma.category.findFirst({ where: { id: categoryId, userId: user.id } });
    if (!category) throw new UserError("Category not found.");
    await prisma.item.create({
      data: {
        userId: user.id,
        categoryId,
        name,
        unitCost: nonNeg(formData.get("unitCost"), "Cost", 0),
        stock: nonNeg(formData.get("stock"), "Starting stock", 0),
        lowStockAt: optNonNeg(formData.get("lowStockAt"), "Alert level"),
      },
    });
  } catch (e) {
    return fail("createItem", e, "We couldn't add the item. Please try again.");
  }
  revalidatePath(`/inventory/${categoryId}`);
  revalidatePath("/inventory");
  return { ok: true };
}

export async function updateItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  let categoryId = "";
  try {
    const id   = String(formData.get("id") || "");
    const cost = nonNeg(formData.get("unitCost"), "Cost");
    const add  = n(formData.get("addStock")); // negative still allowed for corrections
    const lowStockAt = optNonNeg(formData.get("lowStockAt"), "Alert level");

    categoryId = await prisma.$transaction(async (tx) => {
      const existing = await tx.item.findFirst({ where: { id, userId: user.id } });
      if (!existing) throw new UserError("Item not found.");

      // When restocking at a different price, blend old and new stock
      // instead of re-pricing what's already on the shelf.
      let unitCost = cost;
      if (add > 0 && existing.stock > 0 && cost !== existing.unitCost) {
        unitCost = (existing.stock * existing.unitCost + add * cost) / (existing.stock + add);
      }

      await tx.item.update({
        where: { id: existing.id },
        data: { unitCost, lowStockAt, ...(add !== 0 ? { stock: { increment: add } } : {}) },
      });
      if (add !== 0) {
        await tx.stockAdjustment.create({ data: { userId: user.id, itemId: existing.id, delta: add, reason: "restock" } });
      }
      return existing.categoryId;
    });
  } catch (e) {
    return fail("updateItem", e, "We couldn't save the item. Please try again.");
  }

  revalidatePath(`/inventory/${categoryId}`);
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  let categoryId = "";
  try {
    const id = String(formData.get("id") || "");
    const item = await prisma.item.findFirst({ where: { id, userId: user.id } });
    if (!item) throw new UserError("Item not found.");
    categoryId = item.categoryId;
    const used = await prisma.recipeItem.count({ where: { itemId: item.id } });
    if (used > 0) throw new UserError("This item is used by a recipe, so it can't be deleted.");
    await prisma.item.delete({ where: { id: item.id } });
  } catch (e) {
    return fail("deleteItem", e, "We couldn't delete the item. Please try again.");
  }
  revalidatePath(`/inventory/${categoryId}`);
  revalidatePath("/inventory");
  return { ok: true };
}
