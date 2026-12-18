import Link from "next/link";
import RecipeForm from "../RecipeForm";

export const dynamic = "force-dynamic";

export default function NewRecipePage() {
  return (
    <div className="page">
      <header className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="eyebrow"><Link href="/recipes" className="hover:text-accent">Recipes</Link> / New</nav>
        <h1 className="page-title">New recipe</h1>
      </header>
      <RecipeForm />
    </div>
  );
}
