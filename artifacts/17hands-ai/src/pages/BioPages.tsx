import { ArrowRight, Check } from "lucide-react";
import { BrandButton } from "@/components/brand/BrandButton";
import { CircuitTrace } from "@/components/brand/Decor";
import { BioPhones } from "@/components/visuals/BioPhones";
import { BIO_PAGE_PRICE, BIO_PAGE_FOUNDING_SPOTS, BOOKING_URL } from "@/lib/site";
import { fmt, useContent } from "@/i18n";

export default function BioPages() {
  const t = useContent().bio;
  const f = (text: string) => fmt(text, { price: BIO_PAGE_PRICE, spots: BIO_PAGE_FOUNDING_SPOTS });
  const comparison = t.compare.rows;
  return (
    <div className="flex flex-col">
      <section aria-labelledby="bio-title" className="relative overflow-hidden pt-36 pb-20 md:pt-44">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_80%_0%,rgba(224,167,134,0.16),transparent_70%)]" aria-hidden="true" />
        <div className="container relative mx-auto px-4 sm:px-6 max-w-4xl hero-in">
          <p className="eyebrow mb-6">{t.hero.eyebrow}</p>
          <h1 id="bio-title" className="display text-[2.6rem] leading-[1.05] sm:text-6xl text-[var(--brand-text)] mb-8">
            {t.hero.title}<span className="rose-text">{t.hero.accent}</span>
          </h1>
          <p className="text-lg md:text-xl text-[var(--brand-text-2)] leading-relaxed max-w-2xl mb-8">
            {t.hero.body}
          </p>
          <p className="inline-block mb-10 rounded-[var(--radius-badge)] border border-[var(--brand-rose)]/50 px-4 py-2 text-[var(--brand-text)]">
            <span className="rose-text font-semibold">{t.hero.foundingLabel}</span> {f(t.hero.founding)}
          </p>
          <div className="flex flex-wrap gap-4">
            <BrandButton href={BOOKING_URL} placement="bio-hero" size="lg">
              {t.hero.cta} <ArrowRight size={18} aria-hidden="true" />
            </BrandButton>
            <BrandButton href="/anastasia" variant="secondary" size="lg">
              {t.hero.example}
            </BrandButton>
          </div>
        </div>
      </section>

      <section aria-labelledby="converts-title" className="py-20 md:py-24 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-12 items-center mb-14">
            <div className="reveal">
            <p className="eyebrow mb-4">{t.converts.eyebrow}</p>
            <h2 id="converts-title" className="display text-3xl md:text-4xl text-[var(--brand-text)] mb-6">
              {t.converts.title}
            </h2>
            <p className="text-lg text-[var(--brand-text-2)] leading-relaxed">
              {t.converts.body}
            </p>
          </div>
            <BioPhones className="reveal w-full max-w-[340px] mx-auto" />
          </div>
          <ul className="grid sm:grid-cols-2 gap-x-12 gap-y-10">
            {t.converts.items.map((c) => (
              <li key={c.name} className="reveal border-t border-[var(--brand-rose)]/40 pt-6">
                <h3 className="font-sans text-xl font-semibold text-[var(--brand-text)] mb-2">{c.name}</h3>
                <p className="text-[var(--brand-text-2)] leading-relaxed">{c.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="roi-title" className="py-20 md:py-24 bg-atmosphere">
        <div className="container mx-auto px-4 sm:px-6 grid lg:grid-cols-[1fr_1.2fr] gap-12 lg:gap-20">
          <div className="reveal">
            <p className="eyebrow mb-4">{t.roi.eyebrow}</p>
            <h2 id="roi-title" className="display text-3xl md:text-4xl text-[var(--brand-text)] mb-6">
              {t.roi.title}
            </h2>
            <p className="text-lg text-[var(--brand-text-2)] leading-relaxed mb-8">
              {t.roi.body}
            </p>
            <h3 className="font-sans text-lg font-semibold text-[var(--brand-text)] mb-4">{t.roi.dashboardTitle}</h3>
            <ul className="space-y-3">
              {t.roi.metrics.map((m) => (
                <li key={m} className="flex gap-3 text-[var(--brand-text-2)] leading-relaxed">
                  <Check size={18} className="mt-1 shrink-0 text-[var(--brand-rose)]" aria-hidden="true" />
                  {m}
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal overflow-x-auto">
            <table className="w-full text-left">
              <caption className="sr-only">{t.roi.caption}</caption>
              <thead>
                <tr className="border-b border-white/15 text-sm text-[var(--brand-text-2)]">
                  <th scope="col" className="py-3 pr-4 font-medium">{t.roi.colBusiness}</th>
                  <th scope="col" className="py-3 pr-4 font-medium">{t.roi.colWorth}</th>
                  <th scope="col" className="py-3 font-medium">{f(t.roi.colPayback)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {t.roi.rows.map(([who, worth, payback]) => (
                  <tr key={who}>
                    <th scope="row" className="py-5 pr-4 font-semibold text-[var(--brand-text)] align-top">{who}</th>
                    <td className="py-5 pr-4 text-[var(--brand-text-2)] align-top">{worth}</td>
                    <td className="py-5 rose-text align-top">{payback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-6 text-sm text-[var(--brand-text-2)]/90">
              {t.roi.note}
            </p>
          </div>
        </div>
      </section>

      <section id="pricing" aria-labelledby="pricing-title" className="py-20 md:py-24 scroll-mt-24">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="reveal max-w-3xl mb-12">
            <p className="eyebrow mb-4">{f(t.pricing.eyebrow)}</p>
            <h2 id="pricing-title" className="display text-3xl md:text-5xl text-[var(--brand-text)] mb-6">
              <span className="rose-text">{BIO_PAGE_PRICE}</span>{t.pricing.title}
            </h2>
            <p className="text-lg text-[var(--brand-text-2)] leading-relaxed">
              {f(t.pricing.body)}
            </p>
          </div>
          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-12 lg:gap-20">
            <div className="reveal">
              <h3 className="font-sans text-xl font-semibold text-[var(--brand-text)] mb-6">{t.pricing.includedTitle}</h3>
              <ul className="space-y-4">
                {t.pricing.included.map((item) => (
                  <li key={item} className="flex gap-3 text-[var(--brand-text-2)] leading-relaxed">
                    <Check size={18} className="mt-1 shrink-0 text-[var(--brand-rose)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="reveal">
              <h3 className="font-sans text-xl font-semibold text-[var(--brand-text)] mb-6">{t.pricing.provideTitle}</h3>
              <ul className="space-y-3 mb-10">
                {t.pricing.provide.map((item) => (
                  <li key={item} className="flex gap-4 text-[var(--brand-text-2)] leading-relaxed">
                    <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-rose)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-[var(--brand-text-2)] leading-relaxed">
                {t.pricing.domain}
              </p>
            </div>
          </div>

          <h3 className="reveal font-sans text-xl font-semibold text-[var(--brand-text)] mt-20 mb-6">{t.pricing.addOnsTitle}</h3>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-10">
            {t.pricing.addOns.map(([name, price, body]) => (
              <li key={name} className="reveal border-t border-[var(--brand-rose)]/40 pt-6">
                <p className="font-mono text-sm rose-text mb-2">{price}</p>
                <h4 className="font-sans text-lg font-semibold text-[var(--brand-text)] mb-2">{name}</h4>
                <p className="text-[var(--brand-text-2)] leading-relaxed">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="compare-title" className="py-20 md:py-24 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <h2 id="compare-title" className="reveal display text-3xl md:text-4xl text-[var(--brand-text)] mb-10">
            {t.compare.title}
          </h2>
          <div className="reveal overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <thead>
                <tr className="border-b border-white/15 text-sm text-[var(--brand-text-2)]">
                  <th scope="col" className="py-3 pr-4 font-medium"><span className="sr-only">{t.compare.comparedOn}</span></th>
                  <th scope="col" className="py-3 pr-4 font-medium">{t.compare.apps}</th>
                  <th scope="col" className="py-3 px-4 font-semibold rose-text bg-[var(--brand-rose)]/20 border-x border-t border-[var(--brand-rose)]/60">
                    {t.compare.ours}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {comparison.map(([row, apps, ours], i) => (
                  <tr key={row}>
                    <th scope="row" className="py-4 pr-4 font-semibold text-[var(--brand-text)] align-top">{row}</th>
                    <td className="py-4 pr-4 text-[var(--brand-text-2)] align-top">{apps}</td>
                    <td
                      className={`py-4 px-4 font-medium text-[var(--brand-text)] align-top bg-[var(--brand-rose)]/[0.13] border-x border-[var(--brand-rose)]/60 ${
                        i === comparison.length - 1 ? "border-b" : ""
                      }`}
                    >
                      {f(ours)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="reveal mt-8 text-[var(--brand-text-2)] leading-relaxed max-w-3xl">
            {t.compare.note}
          </p>

          <div className="mt-16 grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 border-t border-[var(--brand-rose)]/40 pt-12">
            <div className="reveal">
              <p className="eyebrow mb-4">{t.privacy.eyebrow}</p>
              <h3 id="privacy-title" className="display text-2xl md:text-3xl text-[var(--brand-text)] mb-6">
                {t.privacy.title}<span className="rose-text">{t.privacy.accent}</span>
              </h3>
              <p className="text-lg text-[var(--brand-text-2)] leading-relaxed">
                {t.privacy.body}
              </p>
            </div>
            <div className="reveal">
              <ul aria-labelledby="privacy-title" className="space-y-4 mb-8">
                {t.privacy.items.map((item) => (
                  <li key={item} className="flex gap-3 text-[var(--brand-text)] leading-relaxed">
                    <Check size={18} className="mt-1 shrink-0 text-[var(--brand-rose)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="rose-text text-lg font-semibold leading-relaxed">
                {t.privacy.closing}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="bio-how-title" className="py-20 md:py-24 bg-atmosphere">
        <div className="container mx-auto px-4 sm:px-6">
          <h2 id="bio-how-title" className="reveal display text-3xl md:text-4xl text-[var(--brand-text)] mb-12">
            {t.how.title}
          </h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {t.how.steps.map(([name, body], i) => (
              <li key={name} className="reveal">
                <p className="font-mono text-sm rose-text mb-3">0{i + 1}</p>
                <h3 className="display text-xl text-[var(--brand-text)] mb-2">{name}</h3>
                <p className="text-[var(--brand-text-2)] leading-relaxed">{body}</p>
                {i === 1 && (
                  <a href="/bio-pages/start" className="mt-3 inline-block rose-text underline underline-offset-4">
                    {t.how.alreadyBooked}
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="bio-cta" className="py-24 text-center">
        <div className="container mx-auto px-4 sm:px-6 max-w-2xl">
          <CircuitTrace className="mx-auto mb-8 w-56" />
          <h2 id="bio-cta" className="display text-3xl md:text-5xl text-[var(--brand-text)] mb-6">
            {t.cta.title}
          </h2>
          <p className="text-lg text-[var(--brand-text-2)] mb-10">
            {f(t.cta.body)}
          </p>
          <BrandButton href={BOOKING_URL} placement="bio-bottom" size="lg">
            {t.hero.cta} <ArrowRight size={18} aria-hidden="true" />
          </BrandButton>
        </div>
      </section>
    </div>
  );
}
