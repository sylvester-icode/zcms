import Link from "next/link";
import { auth } from "@/auth";
import { PortraitImage } from "./components/PortraitImage";

const ROLE_DEFAULT_HOME: Record<string, string> = {
  gate_keeper: "/visitors",
  reception: "/inmates",
  do: "/inmates",
  hr: "/officers",
  admin: "/facilities",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  const { callbackUrl } = await searchParams;
  const role = (session?.user as { role?: string } | undefined)?.role ?? "";
  const dashboardHref = ROLE_DEFAULT_HOME[role] ?? "/inmates";
  const loginHref = callbackUrl
    ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/login";

  return (
    <main className="min-h-screen bg-base-200/50 text-base-content">
      {/* Top Institutional Banner */}
      <section className="bg-neutral text-neutral-content border-b-4 border-primary">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Institutional Intro, Crest & Motto */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-primary bg-base-100 shrink-0">
                <PortraitImage
                  src="/zcs.png"
                  alt="Zambia Correctional Service Crest"
                  fallbackText="ZCS"
                  className="object-contain p-1"
                />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-semibold tracking-wider uppercase">
                Republic of Zambia • Ministry of Home Affairs and Internal Security
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Zambia Correctional Service
            </h1>

            <p className="text-base sm:text-lg text-neutral-content/80 max-w-2xl leading-relaxed">
              An integrated digital command, custody, and rehabilitation
              management system dedicated to safe incarceration, offender
              reformation, agricultural productivity, and successful societal
              reintegration across all correctional facilities in Zambia.
            </p>

            {/* Service Motto Callout */}
            <div className="p-4 rounded-xl bg-base-100/10 border border-neutral-content/15 max-w-xl">
              <div className="text-xs uppercase tracking-widest text-primary font-bold">
                Service Motto
              </div>
              <p className="text-lg sm:text-xl font-serif italic mt-1">
                &ldquo;To provide quality custodial services&rdquo;
              </p>
            </div>
          </div>

          {/* Right Portal Access Card */}
          <div className="lg:col-span-5">
            <div className="card bg-base-100 text-base-content shadow-xl border border-base-300">
              <div className="card-body space-y-4">
                {session?.user ? (
                  <>
                    <div className="badge badge-success badge-sm">
                      Active Officer Session
                    </div>
                    <h2 className="card-title text-xl">
                      Welcome back, {session.user.name ?? "Officer"}
                    </h2>
                    <p className="text-sm text-base-content/70">
                      Signed in with role{" "}
                      <span className="font-mono font-semibold uppercase text-primary">
                        {role.replace("_", " ")}
                      </span>
                      . Proceed to your assigned operational module.
                    </p>
                    <Link
                      href={dashboardHref}
                      className="btn btn-primary btn-sm w-full"
                    >
                      Open Duty Dashboard →
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="badge badge-primary badge-outline badge-sm">
                      Restricted Official System
                    </div>
                    <h2 className="card-title text-xl">ZCMS Officer Portal</h2>
                    <p className="text-sm text-base-content/70">
                      Authorized Zambia Correctional Service personnel only.
                      Sign in with your service number and credentials to access
                      custodial, gate, and station records.
                    </p>
                    <Link
                      href={loginHref}
                      className="btn btn-primary btn-sm w-full"
                    >
                      Proceed to Officer Sign-In →
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
            {/* Leadership & High Command Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 space-y-6">
        <div className="border-b border-base-300 pb-3">
          <h2 className="text-2xl font-bold">National &amp; Service Command</h2>
          <p className="text-sm text-base-content/70">
            Constitutional command and executive leadership of the Zambia
            Correctional Service
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card sm:card-side bg-base-100 shadow border border-base-200 overflow-hidden">
            <figure className="relative sm:w-44 bg-base-300 flex items-center justify-center shrink-0 min-h-44">
              <PortraitImage
                src="/president.jpg"
                alt="President of the Republic of Zambia"
                fallbackText="H.E. HH"
              />
            </figure>
            <div className="card-body justify-center">
              <span className="badge badge-primary badge-outline badge-xs uppercase font-semibold">
                Commander-in-Chief
              </span>
              <h3 className="card-title text-lg mt-1">
                H.E. Mr. Hakainde Hichilema
              </h3>
              <p className="text-xs font-semibold text-base-content/70">
                President of the Republic of Zambia
              </p>
              <p className="text-sm text-base-content/80 mt-2">
                Commander-in-Chief of the Defence Force and Head of State,
                championing justice sector modernization, humane custodial
                standards, and correctional food-security initiatives.
              </p>
            </div>
          </div>

          <div className="card sm:card-side bg-base-100 shadow border border-base-200 overflow-hidden">
            <figure className="relative sm:w-44 bg-base-300 flex items-center justify-center shrink-0 min-h-44">
              <PortraitImage
                src="/commissioner-general.jpg"
                alt="Commissioner General of Zambia Correctional Service"
                fallbackText="CG ZCS"
              />
            </figure>
            <div className="card-body justify-center">
              <span className="badge badge-secondary badge-outline badge-xs uppercase font-semibold">
                Head of Service
              </span>
              <h3 className="card-title text-lg mt-1">
                CG Frederick Chilukutu
              </h3>
              <p className="text-xs font-semibold text-base-content/70">
                Commissioner General — Zambia Correctional Service
              </p>
              <p className="text-sm text-base-content/80 mt-2">
                Provides strategic and operational command over all correctional
                facilities, staff welfare, offender rehabilitation programs, and
                commercial farm production across the Republic.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Mandate Pillars */}
      <section className="max-w-7xl mx-auto px-6 pb-12 space-y-6">
        <div className="border-b border-base-300 pb-3">
          <h2 className="text-2xl font-bold">Core Mandate &amp; Pillars</h2>
          <p className="text-sm text-base-content/70">
            Guided by Article 193 of the Constitution of Zambia and the Zambia
            Correctional Service Act
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card bg-base-100 shadow border border-base-200">
            <div className="card-body">
              <h3 className="card-title text-base text-primary">
                1. Safe &amp; Humane Custody
              </h3>
              <p className="text-sm text-base-content/80">
                Ensuring secure containment of remandees and convicted inmates
                in strict compliance with national law and international
                standards for the treatment of prisoners.
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow border border-base-200">
            <div className="card-body">
              <h3 className="card-title text-base text-primary">
                2. Reformation &amp; Skills Training
              </h3>
              <p className="text-sm text-base-content/80">
                Equipping inmates with formal education, vocational trades
                (carpentry, tailoring, mechanics, agriculture), and psychosocial
                counseling to reduce recidivism.
              </p>
            </div>
          </div>

          <div className="card bg-base-100 shadow border border-base-200">
            <div className="card-body">
              <h3 className="card-title text-base text-primary">
                3. Reintegration &amp; National Production
              </h3>
              <p className="text-sm text-base-content/80">
                Partnering with families, communities, and traditional leaders
                for smooth offender reintegration while contributing to national
                food security through ZCS farms and industries.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Historical Evolution Timeline */}
      <section className="bg-base-100 border-t border-base-200">
        <div className="max-w-7xl mx-auto px-6 py-12 space-y-6">
          <div className="border-b border-base-200 pb-3">
            <h2 className="text-2xl font-bold">
              History of the Zambia Correctional Service
            </h2>
            <p className="text-sm text-base-content/70">
              From punitive colonial detention to modern constitutional
              corrections
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="p-5 rounded-xl bg-base-200/60 border border-base-300 space-y-2">
              <span className="badge badge-neutral badge-sm font-mono">
                Pre-1964
              </span>
              <h3 className="font-bold text-base">
                Northern Rhodesia Prison Service
              </h3>
              <p className="text-base-content/80 leading-relaxed">
                Established during the colonial administration primarily as a
                punitive custodial institution focused on containment and hard
                labor across provincial bomas.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-base-200/60 border border-base-300 space-y-2">
              <span className="badge badge-neutral badge-sm font-mono">
                1964 – 2015
              </span>
              <h3 className="font-bold text-base">Zambia Prisons Service</h3>
              <p className="text-base-content/80 leading-relaxed">
                Following Zambia&apos;s independence on 24 October 1964, the
                service was reorganized under the Prisons Act (Cap. 97) with
                headquarters in Kabwe, expanding open-air farms and industrial
                workshops.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-primary/10 border border-primary/30 space-y-2">
              <span className="badge badge-primary badge-sm font-mono">
                2016 – Present
              </span>
              <h3 className="font-bold text-base">
                Zambia Correctional Service (ZCS)
              </h3>
              <p className="text-base-content/80 leading-relaxed">
                Enacted through the 2016 Constitutional Amendment, the service
                officially transitioned from a &ldquo;Prisons Service&rdquo; to
                the <strong>Zambia Correctional Service</strong>, mandating
                holistic offender rehabilitation, human rights compliance, and
                digital records management.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-neutral text-neutral-content/70 text-xs py-6 px-6 border-t border-neutral-content/10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            &copy; {new Date().getFullYear()} sylvester chizu (ZCS)
            &mdash; Bothwell imakando correctional staff training college, Kabwe
          </span>
          <span>ZCMS Integrated Custodial &amp; Administration Platform</span>
        </div>
      </footer>
    </main>
  );
}
