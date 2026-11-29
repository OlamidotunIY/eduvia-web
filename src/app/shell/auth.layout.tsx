import { useLayoutEffect } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTheme } from "@/app/providers/theme-provider";
import { Logo } from "@/shared/ui/logo.tsx";

export function AuthLayout() {
  const { setForcedTheme } = useTheme();

  useLayoutEffect(() => {
    setForcedTheme("light");
    return () => setForcedTheme(null);
  }, [setForcedTheme]);

  return (
    <div className="flex min-h-svh w-full flex-col bg-white text-slate-900">
      <div className="flex shrink-0 items-center justify-start gap-2 px-6 py-5 md:px-10">
        <Link to="/">
          <Logo size="lg" />
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 md:px-8">
        <div className="mx-auto w-full max-w-xl">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
