import { Calendar, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import promoAcademyImg from "@/assets/marketplace/promo-academy.jpg";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";

export function AiPromoBanner() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl bg-[#3D1508] text-white px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Editorial Pitch */}
          <div className="space-y-5 lg:col-span-6">
            <h2 className="font-heading text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
              Learn &amp; teach smarter with Eduvia&apos;s AI Workspace
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
              Whether it&apos;s structuring weekly lesson plans or giving
              students step-by-step practice support, Eduvia AI guides every
              learning milestone from start to finish.
            </p>
            <div className="pt-1">
              <Link
                to={APP_ROUTES.AI_ASSISTANT}
                className={buttonVariants({
                  size: "lg",
                  className:
                    "h-11 rounded-lg bg-white px-6 text-sm font-semibold text-slate-950 hover:bg-slate-100",
                })}
              >
                Explore Eduvia AI
              </Link>
            </div>
          </div>

          {/* Right Layered Graphic Showcase */}
          <div className="relative flex items-center justify-center lg:col-span-6 lg:justify-end">
            <div className="relative w-full max-w-[420px] py-4">
              {/* Main Olive-Backed Tutor Card */}
              <div className="relative mx-auto w-56 overflow-hidden rounded-2xl bg-[#9AA315] shadow-2xl sm:mr-14">
                <div className="aspect-[4/4.2] w-full overflow-hidden">
                  <img
                    src={promoAcademyImg}
                    alt="Tutor guiding an online academy session with Eduvia AI"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="bg-slate-950/75 px-3.5 py-2.5 backdrop-blur-xs">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <span>Adaora</span>
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    <span>4.9</span>
                  </div>
                  <p className="text-[11px] text-white/75">
                    Curriculum &amp; AI Co-pilot
                  </p>
                </div>
              </div>

              {/* Left Translucent Glass Card */}
              <div className="absolute left-0 top-12 w-44 rounded-xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md shadow-xl sm:left-2">
                <Badge
                  variant="outline"
                  className="mb-2 border-white/30 bg-white/10 text-[10px] font-medium text-white"
                >
                  <Sparkles className="size-3" />
                  <span>Built-in AI</span>
                </Badge>
                <p className="text-sm font-semibold leading-snug text-white">
                  Lesson &amp; study automation
                </p>
              </div>

              {/* Bottom-Right White Mini Schedule Card */}
              <div className="absolute bottom-2 right-0 w-48 rounded-xl bg-white p-3 text-slate-950 shadow-2xl">
                <div className="mb-2 flex items-center gap-1.5">
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-orange-500 text-white">
                    <Calendar className="size-2.5" />
                  </span>
                  <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                    Lesson Plan
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, idx) => (
                    <div key={day} className="space-y-1 text-center">
                      <span className="block text-[9px] font-medium text-slate-400">
                        {day}
                      </span>
                      <div
                        className={`h-8 rounded ${
                          idx % 2 === 0 ? "bg-rose-100" : "bg-orange-100/80"
                        }`}
                      />
                      <div
                        className={`h-5 rounded ${
                          idx === 1 ? "bg-emerald-100" : "bg-rose-50"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
