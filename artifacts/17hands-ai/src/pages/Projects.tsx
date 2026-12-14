import { useRef } from "react";
import { ArrowRight, ArrowUpRight, Crown } from "lucide-react";
import { BrandButton } from "@/components/brand/BrandButton";
import { BrowserFrame, PhoneFrame, Shot } from "@/components/visuals/Devices";
import { BOOKING_URL } from "@/lib/site";
import { work } from "@/lib/work";
import { useContent } from "@/i18n";
import { useScrollCraft } from "@/hooks/use-scrollcraft";

/**
 * Personal projects: gifts and experiments, shown to give a sense of range. Each `href` is a
 * page on this site (a standalone document under public/, reached with a native <a>).
 */
const personal = [
  {
    href: "/chelsey/",
    name: "The Crown Is Yours",
    kind: "Birthday gift · 3D billboard and song",
    body: "A birthday surprise for Chelsey, a friend who runs a wig brand built on confidence: her own billboard on an LA street, unveiled in 3D to an original song.",
  },
];

const hostOf = (url: string) => new URL(url).host.replace(/^www\./, "");

export default function Projects() {
  const content = useContent();
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollCraft(rootRef);
  const items = content.home.work.items;
  const sites = work.filter((w) => w.kind === "website");
  const bios = work.filter((w) => w.kind === "bio");

  return (
    <div ref={rootRef}>
      <section className="relative isolate overflow-hidden pt-36 pb-16 md:pt-44 md:pb-20">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_60%_at_80%_20%,rgba(121,40,202,0.28),transparent_70%)]" aria-hidden="true" />
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <p className="eyebrow mb-5">Projects</p>
          <h1 className="display text-5xl sm:text-6xl lg:text-7xl text-[var(--brand-text)] mb-7">
            Things I've <span className="rose-text">built.</span>
          </h1>
          <p className="text-lg md:text-xl text-[var(--brand-text-2)] leading-relaxed max-w-2xl">
            Client websites, link-in-bio pages and the occasional gift for a friend. Everything here is live, so open it and try it.
          </p>
        </div>
      </section>

      <section aria-labelledby="sites-title" className="py-20 md:py-24 bg-[var(--brand-primary)]">
        <div className="container mx-auto px-4 sm:px-6">
          <h2 id="sites-title" className="display text-4xl md:text-5xl text-[var(--brand-text)] mb-12">Websites.</h2>
          <div className="grid gap-16 lg:grid-cols-2">
            {sites.map((w) => {
              const copy = items[w.id];
              return (
                <article key={w.id} data-sc-in>
                  <div className="relative mb-8 pr-[18%]">
                    <BrowserFrame url={hostOf(w.url)}><Shot src={w.desktop!} alt={`${copy.name} on desktop`} /></BrowserFrame>
                    <PhoneFrame className="absolute -bottom-6 right-0 w-[24%]"><Shot src={w.phone} alt={`${copy.name} on a phone`} /></PhoneFrame>
                  </div>
                  <h3 className="font-sans text-xl font-semibold text-[var(--brand-text)]">{copy.name}</h3>
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--brand-text-2)] mt-1 mb-3">{copy.kind}</p>
                  <p className="text-[var(--brand-text-2)] leading-relaxed mb-4 max-w-lg">{copy.body}</p>
                  <a href={w.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rose-text underline underline-offset-4 hover:text-[var(--brand-text)]">
                    {content.home.work.visit} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only">: {copy.name}{content.common.newTab}</span>
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="bios-title" className="py-20 md:py-24">
        <div className="container mx-auto px-4 sm:px-6">
          <h2 id="bios-title" className="display text-4xl md:text-5xl text-[var(--brand-text)] mb-12">Link-in-bio pages.</h2>
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {bios.map((w) => {
              const copy = items[w.id];
              return (
                <article key={w.id} data-sc-in>
                  <PhoneFrame className="mx-auto mb-8 w-[62%] max-w-[240px]"><Shot src={w.phone} alt={`${copy.name}'s bio page on a phone`} /></PhoneFrame>
                  <h3 className="font-sans text-xl font-semibold text-[var(--brand-text)]">{copy.name}</h3>
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--brand-text-2)] mt-1 mb-3">{copy.kind}</p>
                  <p className="text-[var(--brand-text-2)] leading-relaxed mb-4">{copy.body}</p>
                  <a href={w.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rose-text underline underline-offset-4 hover:text-[var(--brand-text)]">
                    {content.home.work.visit} <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only">: {copy.name}{content.common.newTab}</span>
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="personal-title" className="py-20 md:py-24 border-t border-border">
        <div className="container mx-auto px-4 sm:px-6">
          <h2 id="personal-title" className="display text-4xl md:text-5xl text-[var(--brand-text)] mb-4">Made for fun.</h2>
          <p className="text-lg text-[var(--brand-text-2)] mb-12 max-w-2xl">Gifts and experiments, built for people I care about.</p>
          <div className="grid gap-8 md:grid-cols-2">
            {personal.map((p) => (
              <a
                key={p.href}
                href={p.href}
                data-sc-in
                className="group block rounded-2xl bg-[var(--brand-primary)] p-8 md:p-10 ring-1 ring-[var(--brand-rose)]/30 transition hover:ring-[var(--brand-rose)]"
              >
                <Crown size={40} strokeWidth={1.25} className="text-[var(--brand-rose)] mb-8" aria-hidden="true" />
                <h3 className="display text-3xl text-[var(--brand-text)] mb-2">{p.name}</h3>
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--brand-text-2)] mb-4">{p.kind}</p>
                <p className="text-[var(--brand-text-2)] leading-relaxed mb-6">{p.body}</p>
                <span className="inline-flex items-center gap-1.5 rose-text underline underline-offset-4 group-hover:text-[var(--brand-text)]">
                  Open it <ArrowRight size={16} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28 bg-atmosphere">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl text-center">
          <h2 className="display text-4xl md:text-5xl text-[var(--brand-text)] mb-6">Want one of <span className="rose-text">your own?</span></h2>
          <p className="text-lg text-[var(--brand-text-2)] mb-10">A website, a bio page or something one of a kind. Tell me what you have in mind.</p>
          <BrandButton href={BOOKING_URL} placement="projects-bottom" size="lg">{content.common.book} <ArrowRight size={18} aria-hidden="true" /></BrandButton>
        </div>
      </section>
    </div>
  );
}
