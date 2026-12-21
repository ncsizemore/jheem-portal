import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Placeholder from "@/components/study/Placeholder";
import { shieldMsaConfig } from "@/config/model-configs";
import { shieldLocations, shieldShowsModelFit } from "@/config/shield";
import { ALL_CITIES } from "@/data/cities";

export const metadata: Metadata = {
  title: "Doxy-PEP and syphilis in U.S. cities | SHIELD | JHEEM",
  description:
    "Explore how Doxy-PEP use among eligible men who have sex with men could affect syphilis in 10 U.S. metropolitan areas.",
};

const cities = ALL_CITIES.filter((city) => shieldLocations.includes(city.code));
const levels = shieldMsaConfig.scenarios;
const selectClass =
  "w-full min-w-0 rounded-none border border-[#9caeb8] bg-white px-3 py-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hopkins-blue";

export default function ShieldOverviewPage() {
  return (
    <div className="editorial-page bg-white text-ink">
      <header className="border-b border-rule">
        <div className="site-container grid gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-16 lg:py-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-hopkins-blue">
              SHIELD · Syphilis city study
            </p>
            <h1 className="editorial-title mt-5 max-w-2xl text-[2.6rem] leading-[1.08] sm:text-[3.4rem]">
              How much could Doxy-PEP reduce syphilis?
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              We modeled Doxy-PEP use among eligible men who have sex with men
              (MSM) in {cities.length} U.S. metropolitan areas. Explore how each
              level of coverage could change new syphilis infections and
              diagnoses, compared with no Doxy-PEP.
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted">
              In each scenario, Doxy-PEP use rises from 2023 and reaches 5% to
              50% of eligible MSM by 2030.
            </p>
            <div className="mt-7 border-t border-rule pt-5">
              <Placeholder inline>
                authors · journal or status · year
              </Placeholder>
              <a
                href="#publication"
                className="editorial-link mt-3 block w-fit text-sm"
              >
                Publication and methods <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
          <section
            id="local-results"
            aria-labelledby="local-results-heading"
            className="min-w-0 scroll-mt-6 self-start border-t-2 border-hopkins-blue bg-paper p-6 sm:scroll-mt-44 sm:p-8"
          >
            <h2
              id="local-results-heading"
              className="font-serif text-[2rem] leading-tight tracking-[-0.02em]"
            >
              Explore your area
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Compare new syphilis infections, then explore diagnoses, testing
              and groups.
            </p>
            <form
              action="/shield/explorer"
              method="get"
              aria-label="Explore SHIELD results"
              className="mt-6 space-y-5"
            >
              <div>
                <label
                  htmlFor="shield-location"
                  className="mb-2 block text-sm font-medium"
                >
                  Metropolitan area
                </label>
                <select
                  id="shield-location"
                  name="loc"
                  required
                  defaultValue=""
                  className={selectClass}
                >
                  <option value="" disabled>
                    Choose an area…
                  </option>
                  {cities.map((city) => (
                    <option key={city.code} value={city.code}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="shield-coverage"
                  className="mb-2 block text-sm font-medium"
                >
                  Doxy-PEP coverage by 2030
                </label>
                <select
                  id="shield-coverage"
                  name="scenario"
                  defaultValue={levels[0].id}
                  className={selectClass}
                >
                  {levels.map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.label.replace("Doxy-PEP ", "")} of eligible MSM
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-between gap-4 bg-hopkins-blue px-4 py-3 text-sm font-medium text-white hover:bg-ink"
              >
                View results <span aria-hidden="true">→</span>
              </button>
            </form>
            <Link
              href="/shield/explorer"
              prefetch={false}
              className="editorial-link mt-5 inline-block text-sm"
            >
              Browse the map
            </Link>
          </section>
        </div>
      </header>

      <section
        id="findings"
        aria-labelledby="findings-heading"
        className="scroll-mt-44 border-b border-rule"
      >
        <div className="site-container grid gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.3fr)] lg:gap-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Findings from the study
            </p>
            <h2 id="findings-heading" className="editorial-section-title mt-4">
              What Doxy-PEP is, and what we asked
            </h2>
            <p className="mt-5 text-base leading-relaxed text-muted">
              Doxy-PEP is doxycycline taken after sex to prevent syphilis and
              other bacterial sexually transmitted infections.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Coverage here is the share of eligible MSM using Doxy-PEP, not of
              all MSM or of the whole population.
            </p>
          </div>
          <div className="space-y-4">
            <Placeholder>
              two or three headline findings from the paper, with the numbers
              the authors want quoted.
            </Placeholder>
            <Placeholder>
              who is eligible for Doxy-PEP in the model, in one sentence.
            </Placeholder>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="methods-heading"
        className="border-b border-rule bg-paper"
      >
        <div className="site-container grid gap-7 py-10 sm:py-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.3fr)] lg:gap-20">
          <h2 id="methods-heading" className="editorial-section-title">
            How the results were made
          </h2>
          <div className="space-y-4 text-base leading-relaxed text-muted">
            <p>
              Each area has its own model, calibrated to local syphilis
              surveillance data through 2021. Every result summarizes 1,000
              calibrated simulations: the line is the median and the band
              holds the middle 95%.
            </p>
            <p>
              Observed data from local health departments are not shown on
              this site, because some departments restrict reuse.
            </p>
            {shieldShowsModelFit && (
              <Link href="/shield/calibration" className="editorial-link inline-block text-sm">
                See how the model fits observed data <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section
        id="publication"
        aria-labelledby="publication-heading"
        className="scroll-mt-44"
      >
        <div className="site-container grid gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)] lg:gap-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Publication
            </p>
            <h2 id="publication-heading" className="sr-only">
              Publication
            </h2>
            <div className="mt-4 space-y-4">
              <Placeholder>the paper&rsquo;s title.</Placeholder>
              <Placeholder>the author list.</Placeholder>
              <Placeholder>
                journal and status (submitted, accepted, published), the DOI
                when there is one, and the citation to copy.
              </Placeholder>
            </div>
          </div>
          <div className="space-y-4 border-t border-rule pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <h3 className="text-base font-medium">Data and code</h3>
            <Placeholder>
              where readers can find the model code and simulation results, and
              under what license.
            </Placeholder>
            <Placeholder>funding acknowledgment, if the team wants one here.</Placeholder>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
