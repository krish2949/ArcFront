"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import Shell from "@/components/Shell";
import Spinner from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { BreadcrumbProvider } from "@/lib/breadcrumbs";

/** Everything under (console) needs a signed-in user; anyone else is sent to /login. */
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return (
      <div className="splash">
        <Spinner />
      </div>
    );
  }
  return (
    <BreadcrumbProvider>
      <Shell>{children}</Shell>
    </BreadcrumbProvider>
  );
}
