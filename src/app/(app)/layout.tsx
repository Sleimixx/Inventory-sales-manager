import NavSidebar from "./NavSidebar";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen md:flex">
      <NavSidebar username={user.username} shopName={user.shopName || user.username} />
      <main className="min-w-0 flex-1 px-5 pb-12 pt-20 sm:px-8 md:pl-14 md:pr-10 md:pt-10 lg:pl-16 lg:pr-12 xl:pl-20">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
