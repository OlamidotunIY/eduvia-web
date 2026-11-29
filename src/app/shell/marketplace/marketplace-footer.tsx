import { Link } from "react-router-dom";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import { authStore } from "@/shared/store";
import { Logo } from "@/shared/ui/logo";

export function MarketplaceFooter() {
  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const logoTo = isAuthenticated
    ? APP_ROUTES.MARKETPLACE_SUBJECTS
    : APP_ROUTES.HOME;

  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link to={logoTo} className="inline-block">
              <Logo size="md" />
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-slate-600">
              The all-in-one tutoring marketplace and live teaching operating
              system for K-12 academies, teachers, parents, and students.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link
                  to={APP_ROUTES.MARKETPLACE_SUBJECTS}
                  className="hover:text-slate-950 transition-colors"
                >
                  Browse Subjects
                </Link>
              </li>
              <li>
                <Link
                  to={subjectBrowseRoute("mathematics-and-quantitative")}
                  className="hover:text-slate-950 transition-colors"
                >
                  Mathematics Tuition
                </Link>
              </li>
              <li>
                <Link
                  to={subjectBrowseRoute("sciences")}
                  className="hover:text-slate-950 transition-colors"
                >
                  Science &amp; STEM
                </Link>
              </li>
              <li>
                <Link
                  to={`${APP_ROUTES.MARKETPLACE_SUBJECTS}?hiring=true`}
                  className="hover:text-slate-950 transition-colors"
                >
                  Teaching Positions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link
                  to={APP_ROUTES.PLATFORM}
                  className="hover:text-slate-950 transition-colors"
                >
                  Product &amp; Features
                </Link>
              </li>
              <li>
                <Link
                  to={APP_ROUTES.AI}
                  className="hover:text-slate-950 transition-colors"
                >
                  Teaching Assistant
                </Link>
              </li>
              <li>
                <Link
                  to={APP_ROUTES.WHO_ITS_FOR}
                  className="hover:text-slate-950 transition-colors"
                >
                  Who It&apos;s For
                </Link>
              </li>
              <li>
                <Link
                  to={APP_ROUTES.PRICING}
                  className="hover:text-slate-950 transition-colors"
                >
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Portals
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link
                  to={`${APP_ROUTES.HOME}?auth=signup&mode=create_org&returnTo=${encodeURIComponent(APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION)}`}
                  className="hover:text-slate-950 transition-colors"
                >
                  Launch an Academy
                </Link>
              </li>
              <li>
                <Link
                  to={`${APP_ROUTES.HOME}?auth=login&mode=student`}
                  className="hover:text-slate-950 transition-colors"
                >
                  Student Sign In
                </Link>
              </li>
              <li>
                <Link
                  to={`${APP_ROUTES.HOME}?auth=login`}
                  className="hover:text-slate-950 transition-colors"
                >
                  Teacher &amp; Parent Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Eduvia. Built for real tutoring teams and families.</p>
          <p>Marketplace Discovery &amp; Academy Operations</p>
        </div>
      </div>
    </footer>
  );
}
