"use client";

import { useActionState } from "react";
import { updateCategory, deleteCategory } from "./actions";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { IconTrash } from "@/components/icons";
import type { FormState } from "@/lib/form";

const initial: FormState = {};

export default function CategorySettings({
  category,
}: {
  category: { id: string; name: string; unit: string };
}) {
  const [state, action, pending] = useActionState(updateCategory, initial);

  return (
    <section className="card card-pad flex flex-wrap items-end justify-between gap-4">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={category.id} />
        <label className="field">
          Category name
          <input name="name" defaultValue={category.name} className="input w-56" />
        </label>
        <label className="field">
          Unit
          <input name="unit" defaultValue={category.unit} className="input w-28" />
        </label>
        <button disabled={pending} className="btn-secondary">{pending ? "Saving…" : "Save changes"}</button>
        {state.error && <p role="alert" className="msg-error w-full">{state.error}</p>}
        {state.ok && <p role="status" className="msg-ok w-full">Saved.</p>}
      </form>
      <ConfirmDeleteButton
        action={deleteCategory}
        name="id"
        value={category.id}
        label="Delete category"
        confirm={`Delete the "${category.name}" category? This can't be undone.`}
        className="btn-danger"
      >
        <IconTrash size={16} /> Delete category
      </ConfirmDeleteButton>
    </section>
  );
}
