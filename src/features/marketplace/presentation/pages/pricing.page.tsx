import { ArrowRight, CheckCircle2, CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";

const TIERS = [
  {
    name: "Starter",
    badge: "Launch Cohort",
    audience:
      "For independent tutors and small academies moving away from spreadsheets",
    price: "Free to list",
    features: [
      "Public Eduvia Marketplace profile & tutor applications",
      "Class scheduling & automatic Zoom / Google Meet links",
      "Interactive live learning boards for every lesson",
      "Parent portal, child profiles & structured lesson reports",
    ],
  },
  {
    name: "Professional",
    badge: "Most Popular",
    featured: true,
    audience:
      "For growing K-12 tutoring organizations running multiple subjects and cohorts",
    price: "Custom academy tier",
    features: [
      "Custom staff permissions & team role management",
      "Full syllabus alignment & shared academy question bank",
      "Topic mastery tracking & teacher score adjustments",
      "Stripe & PayPal recurring parent tuition plans + discounts",
      "Smart Teaching Assistant for prep & report drafts",
    ],
  },
  {
    name: "Enterprise",
    badge: "Multi-Branch",
    audience:
      "For multi-location academies and international tutoring networks",
    price: "Volume agreement",
    features: [
      "Executive insights: enrollment funnel, teacher KPIs & retention",
      "Expanded teaching assistant usage & custom handbook indexing",
      "Featured marketplace placement & team onboarding support",
      "Custom regional curriculum setup",
    ],
  },
];

export function PricingShowcasePage() {
  return (
    <div className="w-full bg-background text-foreground">
      <section className="border-b border-border bg-muted/40 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CreditCard className="size-3.5" />
              Flexible Academy Plans
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Built for growing tutoring academies — and effortless family
              billing
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg leading-relaxed">
              Launch your academy workspace, list on the Eduvia Marketplace for
              free discovery, and collect recurring parent tuition via Stripe or
              PayPal.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {TIERS.map((tier) => (
              <article
                key={tier.name}
                className={`flex flex-col justify-between rounded-2xl border bg-background p-7 ${
                  tier.featured
                    ? "border-emerald-700 ring-2 ring-emerald-700/15 shadow-md"
                    : "border-border shadow-2xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading text-xl font-bold text-foreground">
                      {tier.name}
                    </h2>
                    <Badge
                      variant={tier.featured ? "default" : "secondary"}
                      className={
                        tier.featured
                          ? "bg-emerald-700 text-white text-[11px]"
                          : "bg-muted text-foreground/90 text-[11px]"
                      }
                    >
                      {tier.badge}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                    {tier.audience}
                  </p>
                  <p className="mt-5 font-heading text-2xl font-bold text-foreground">
                    {tier.price}
                  </p>
                  <ul className="mt-6 space-y-2.5 border-t border-border pt-5">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs sm:text-sm text-foreground/90"
                      >
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`${APP_ROUTES.HOME}?auth=signup&mode=create_org&returnTo=${encodeURIComponent(APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION)}`}
                  className={buttonVariants({
                    variant: tier.featured ? "default" : "outline",
                    className: `mt-8 w-full gap-1.5 rounded-md font-semibold ${
                      tier.featured
                        ? "bg-emerald-700 text-white hover:bg-emerald-800"
                        : "border-border text-foreground hover:bg-muted/70"
                    }`,
                  })}
                >
                  Get Started
                  <ArrowRight className="size-3.5" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
