import NavSidebar from "./NavSidebar";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen md:flex">
      <NavSidebar username={user.username} shopName={user.shopName || user.username} />
      <main className="min-w-0 flex-1 px-4 pb-12 pt-20 sm:px-6 md:px-10 md:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
