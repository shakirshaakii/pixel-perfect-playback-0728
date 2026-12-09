/** Content sections. Each reads the template's section style so the same content takes different shapes. */
import { MapPin, Minus, Plus, Quote } from "lucide-react";

import { cn } from "@/lib/utils";

import { Body, Display, Eyebrow, SamplePhoto, Section, SiteButton, rule, useScale, useSite } from "./context";

type P = { index: number };

export function AboutSection({ index }: P) {
  const { template, content } = useSite();
  const style = template.dna.about;
  if (style === "centered") {
    return (
      <Section id="about" index={index} center>
        <div className="mx-auto max-w-[680px] text-center">
          <div className="mx-auto size-28 overflow-hidden rounded-full @3xl:size-36"><SamplePhoto kind="couple" label={false} /></div>
          <Eyebrow className="mt-8">About</Eyebrow>
          <Display className="mt-3">Hello, we’re {content.studio}</Display>
          <Body className="mt-6">{content.intro}</Body>
          <p className="site-display mt-6 text-[26px] italic" style={{ color: "var(--s-accent)" }}>{content.photographer}</p>
        </div>
      </Section>
    );
  }
  if (style === "portrait") {
    return (
      <Section id="about" index={index}>
        <div className="grid items-center gap-10 @3xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] @5xl:gap-20">
          <div className="aspect-[3/4] overflow-hidden rounded-t-full"><SamplePhoto kind="couple" /></div>
          <div>
            <Eyebrow>Meet the photographer</Eyebrow>
            <Display className="mt-3">{content.photographer}</Display>
            <Body className="mt-6">{content.bio}</Body>
            <Body className="mt-4">{content.intro}</Body>
            <SiteButton className="mt-8">Read our story</SiteButton>
          </div>
        </div>
      </Section>
    );
  }
  return (
    <Section id="about" index={index}>
      <div className="grid items-center gap-10 @3xl:grid-cols-2 @5xl:gap-20">
        <SamplePhoto kind="couple" className="aspect-[4/5]" />
        <div>
          <Eyebrow>About</Eyebrow>
          <Display className="mt-3">Hello, we’re {content.studio}</Display>
          <Body className="mt-6">{content.intro}</Body>
          <Body className="mt-4">{content.bio}</Body>
          <p className="site-display mt-6 text-[26px] italic" style={{ color: "var(--s-accent)" }}>{content.photographer}</p>
        </div>
      </div>
    </Section>
  );
}

export function ServicesSection({ index }: P) {
  const { template, content } = useSite();
  const style = template.dna.services;
  const head = { id: "services", index, eyebrow: "Services", title: "How we can help" };
  if (style === "columns") {
    return (
      <Section {...head}>
        <div className="grid gap-10 @3xl:grid-cols-2 @5xl:grid-cols-4 @5xl:gap-6">
          {content.services.map((s, i) => (
            <div key={s.name}>
              <SamplePhoto kind={(["couple", "venue", "reception", "details"] as const)[i % 4] ?? "couple"} index={i} label={i === 0} className="aspect-[4/3]" />
              <h3 className="site-display mt-5 text-[22px]">{s.name}</h3>
              <Body className="mt-2 text-[14px]">{s.description}</Body>
              <p className="site-label mt-3 text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--s-accent)" }}>{s.from}</p>
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if (style === "numbered") {
    return (
      <Section {...head}>
        <div className="grid gap-x-16 gap-y-12 @3xl:grid-cols-2">
          {content.services.map((s, i) => (
            <div key={s.name} className="grid grid-cols-[56px_minmax(0,1fr)] gap-4">
              <span className="site-display text-[40px] leading-none" style={{ color: "var(--s-accent)" }}>{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="site-display text-[24px]">{s.name}</h3>
                <Body className="mt-2 text-[14px]">{s.description}</Body>
                <p className="mt-3 text-[13px]" style={{ color: "var(--s-soft)" }}>{s.from}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>
    );
  }
  return (
    <Section {...head}>
      <ul className="border-t" style={rule}>
        {content.services.map((s) => (
          <li key={s.name} className="grid gap-2 border-b py-7 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] @3xl:items-baseline @3xl:gap-10" style={rule}>
            <h3 className="site-display text-[24px] @3xl:text-[28px]">{s.name}</h3>
            <Body className="text-[14px]">{s.description}</Body>
            <span className="site-label text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--s-accent)" }}>{s.from}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function PackagesSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="packages" index={index} eyebrow="Packages" title="Choose your coverage">
      <div className="grid gap-5 @3xl:grid-cols-3">
        {content.packages.map((p) => (
          <div key={p.name} className="flex flex-col border p-7 @3xl:p-8" style={p.highlight ? { borderColor: "var(--s-accent)", background: "var(--s-bg)" } : { ...rule, background: "var(--s-bg)" }}>
            {p.highlight ? <Eyebrow className="mb-3">Most booked</Eyebrow> : <span className="mb-3 h-[14px]" />}
            <h3 className="site-display text-[28px]">{p.name}</h3>
            <p className="mt-1 text-[15px]" style={{ color: "var(--s-soft)" }}>{p.price}</p>
            <ul className="mt-6 space-y-2.5 text-[14px]">
              {p.items.map((item) => <li key={item} className="border-b pb-2.5" style={rule}>{item}</li>)}
            </ul>
            <SiteButton className="mt-8">Enquire</SiteButton>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function FeaturedSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="featured" index={index} eyebrow="Wedding stories" title="Featured couples">
      <div className="space-y-12">
        {content.projects.slice(0, 3).map((p, i) => (
          <article key={p.title} className={cn("grid items-center gap-6 @3xl:grid-cols-2 @3xl:gap-14")}>
            <SamplePhoto kind={p.kind} index={i + 1} className={cn("aspect-[3/2]", i % 2 && "@3xl:order-2")} />
            <div>
              <Eyebrow>{p.place}</Eyebrow>
              <h3 className="site-display mt-3 text-[30px] @3xl:text-[38px]">{p.title}</h3>
              <Body className="mt-3 text-[14px]">Two days of family, colour and quiet moments in between.</Body>
              <p className="site-label mt-5 text-[11px] uppercase tracking-[0.22em]">View the story →</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}

export function ReviewsSection({ index }: P) {
  const { template, content } = useSite();
  const style = template.dna.reviews;
  const first = content.reviews[0];
  if (style === "single" && first) {
    return (
      <Section id="reviews" index={index} center>
        <figure className="mx-auto max-w-[820px] text-center">
          <Quote aria-hidden="true" className="mx-auto size-8" strokeWidth={1} style={{ color: "var(--s-accent)" }} />
          <blockquote className="site-display mt-6 text-[26px] italic leading-[1.35] @3xl:text-[36px]">“{first.text}”</blockquote>
          <figcaption className="site-label mt-8 text-[12px] uppercase tracking-[0.24em]">{first.couple} · {first.place}</figcaption>
          <div aria-hidden="true" className="mt-8 flex justify-center gap-2">{content.reviews.map((r, i) => <span key={r.couple} className="size-1.5 rounded-full" style={{ background: i === 0 ? "var(--s-ink)" : "color-mix(in oklab, var(--s-ink) 25%, transparent)" }} />)}</div>
        </figure>
      </Section>
    );
  }
  if (style === "stack") {
    return (
      <Section id="reviews" index={index} eyebrow="Kind words" title="From our couples">
        <div className="space-y-12">
          {content.reviews.slice(0, 2).map((r, i) => (
            <figure key={r.couple} className="grid items-center gap-6 @3xl:grid-cols-[180px_minmax(0,1fr)] @3xl:gap-12">
              <SamplePhoto kind="couple" index={i + 2} label={i === 0} className="aspect-square max-w-[180px]" />
              <div>
                <blockquote className="site-display text-[22px] leading-[1.45] @3xl:text-[28px]">“{r.text}”</blockquote>
                <figcaption className="mt-4 text-[13px]" style={{ color: "var(--s-soft)" }}>{r.couple}, {r.place}</figcaption>
              </div>
            </figure>
          ))}
        </div>
      </Section>
    );
  }
  return (
    <Section id="reviews" index={index} eyebrow="Kind words" title="From our couples">
      <div className="grid gap-10 @3xl:grid-cols-3 @3xl:gap-8">
        {content.reviews.map((r) => (
          <figure key={r.couple} className="border-t pt-6" style={rule}>
            <blockquote className="text-[15px] leading-7">“{r.text}”</blockquote>
            <figcaption className="site-display mt-5 text-[20px]">{r.couple}</figcaption>
            <p className="text-[12px]" style={{ color: "var(--s-soft)" }}>{r.place}</p>
          </figure>
        ))}
      </div>
    </Section>
  );
}

function Details() {
  const { content } = useSite();
  const rows = [["Email", content.email], ["Phone", content.phone], ["WhatsApp", content.whatsapp], ["Studio", content.address], ["Instagram", content.instagram]];
  return (
    <dl className="space-y-4 text-[14px]">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
          <dt className="site-label text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--s-soft)" }}>{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ContactSection({ index }: P) {
  const { template, content } = useSite();
  const style = template.dna.contact;
  if (style === "minimal") {
    return (
      <Section id="contact" index={index}>
        <Eyebrow>Contact</Eyebrow>
        <p className="site-display mt-4 break-words text-[34px] leading-[1.05] @3xl:text-[64px]">{content.email}</p>
        <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[14px]" style={{ color: "var(--s-soft)" }}>
          <span>{content.phone}</span><span>WhatsApp {content.whatsapp}</span><span>{content.instagram}</span>
        </div>
        <a href={`mailto:${content.email}`} className="mt-10 inline-block underline underline-offset-4">Email the studio</a>
      </Section>
    );
  }
  if (style === "centered") {
    return (
      <Section id="contact" index={index} eyebrow="Contact" title="Tell us about your wedding" center>
        <div className="mx-auto max-w-[640px]"><Details /></div>
        <div className="mx-auto mt-12 flex max-w-[640px] flex-wrap justify-center gap-x-8 gap-y-2 text-[13px]" style={{ color: "var(--s-soft)" }}>
          <span>{content.email}</span><span>{content.phone}</span><span>{content.instagram}</span>
        </div>
      </Section>
    );
  }
  return (
    <Section id="contact" index={index} eyebrow="Contact" title="Let’s talk about your day">
      <div className="grid gap-12 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @5xl:gap-20">
        <Details />
        <div><Body>Share your wedding date, location and what you have in mind. We would love to hear your story.</Body><a href={`mailto:${content.email}`} className="mt-6 inline-block underline underline-offset-4">Email the studio</a></div>
      </div>
    </Section>
  );
}

export function CtaSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="cta" index={index} center>
      <div className="mx-auto max-w-[760px] text-center">
        <Display>{content.cta.heading}</Display>
        <SiteButton className="mt-8">{content.cta.button}</SiteButton>
      </div>
    </Section>
  );
}

export function FaqSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="faq" index={index} eyebrow="Questions" title="Good to know">
      <ul className="mx-auto max-w-[820px] border-t" style={rule}>
        {content.faq.map((f, i) => (
          <li key={f.q} className="border-b py-6" style={rule}>
            <p className="flex items-center justify-between gap-6 text-[17px]">
              {f.q}
              {i === 0 ? <Minus aria-hidden="true" className="size-4 shrink-0" /> : <Plus aria-hidden="true" className="size-4 shrink-0" />}
            </p>
            {i === 0 ? <Body className="mt-3 text-[14px]">{f.a}</Body> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function AwardsSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="awards" index={index} eyebrow="Recognition" center>
      <ul className="grid gap-6 text-center @3xl:grid-cols-4">
        {content.awards.map((a) => <li key={a} className="site-display border-y py-6 text-[20px]" style={rule}>{a}</li>)}
      </ul>
    </Section>
  );
}

export function JourneySection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="journey" index={index} eyebrow="Journey" title="How I got here">
      <ol className="relative grid gap-8 @3xl:grid-cols-4 @3xl:gap-6">
        <span aria-hidden="true" className="absolute left-[5px] top-2 h-[calc(100%-16px)] w-px @3xl:left-0 @3xl:top-[5px] @3xl:h-px @3xl:w-full" style={{ background: "color-mix(in oklab, var(--s-ink) 20%, transparent)" }} />
        {content.journey.map((j) => (
          <li key={j.year} className="relative pl-8 @3xl:pl-0 @3xl:pt-8">
            <span aria-hidden="true" className="absolute left-0 top-1 size-[11px] rounded-full @3xl:top-0" style={{ background: "var(--s-accent)" }} />
            <p className="site-display text-[30px] leading-none">{j.year}</p>
            <Body className="mt-3 text-[14px]">{j.text}</Body>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function PhilosophySection({ index }: P) {
  const { content } = useSite();
  const s = useScale();
  return (
    <Section id="philosophy" index={index}>
      <div className="grid items-center gap-10 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] @5xl:gap-20">
        <div className={s.align === "center" ? "@3xl:text-left" : ""}>
          <Eyebrow>Philosophy</Eyebrow>
          <p className="site-display mt-5 text-[30px] leading-[1.3] @3xl:text-[42px]">{content.philosophy}</p>
        </div>
        <SamplePhoto kind="details" index={3} className="aspect-[3/4]" />
      </div>
    </Section>
  );
}

export function JournalSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="journal" index={index} eyebrow="Journal" title="Notes from recent weddings">
      <div className="grid gap-10 @3xl:grid-cols-3 @3xl:gap-6">
        {content.journal.map((j, i) => (
          <article key={j.title}>
            <SamplePhoto kind={(["venue", "ceremony", "couple"] as const)[i % 3] ?? "venue"} index={i + 4} label={i === 0} className="aspect-[3/2]" />
            <p className="mt-4 text-[12px]" style={{ color: "var(--s-soft)" }}>{j.date}</p>
            <h3 className="site-display mt-1 text-[22px] leading-snug">{j.title}</h3>
          </article>
        ))}
      </div>
    </Section>
  );
}

export function TeamSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="team" index={index} eyebrow="Team" title="The people behind the camera" center>
      <div className="grid gap-10 @3xl:grid-cols-3">
        {content.team.map((m, i) => (
          <div key={m.role} className="text-center">
            <div className="mx-auto size-36 overflow-hidden rounded-full"><SamplePhoto kind="couple" index={i} label={i === 0} /></div>
            <p className="site-display mt-5 text-[22px]">{m.name}</p>
            <p className="text-[13px]" style={{ color: "var(--s-soft)" }}>{m.role}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function LocationSection({ index }: P) {
  const { content } = useSite();
  return (
    <Section id="location" index={index} eyebrow="Visit the studio" title={content.location}>
      <div className="grid gap-8 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @3xl:items-center">
        <div>
          <Body>{content.address}</Body>
          <Body className="mt-2">By appointment, Monday to Saturday.</Body>
        </div>
        <div className="grid aspect-[16/9] place-items-center border text-center" style={{ ...rule, background: "var(--s-surface)" }}>
          <div className="px-6">
            <MapPin aria-hidden="true" className="mx-auto size-6" strokeWidth={1.3} style={{ color: "var(--s-accent)" }} />
            <p className="mt-3 text-[13px]" style={{ color: "var(--s-soft)" }}>Map not connected yet · a “Get directions” link shows instead</p>
          </div>
        </div>
      </div>
    </Section>
  );
}

/** Three genuinely different arrangements for the wedding photography process. */
export function ProcessSection({ index }: P) {
  const { content, template } = useSite();
  const numbered = template.dna.services === "numbered";
  const columns = template.dna.services === "columns";
  return <Section id="process" index={index} eyebrow="Our approach" title="From the first hello to your album">
    <ol className={cn(columns ? "grid gap-10 @3xl:grid-cols-3" : "space-y-8")}>
      {content.process.map((step, i) => <li key={step.name} className={cn("border-t pt-6", numbered && "grid grid-cols-[64px_minmax(0,1fr)] gap-6")} style={rule}>
        {numbered ? <span className="site-display text-[40px]" style={{ color: "var(--s-accent)" }}>{String(i + 1).padStart(2, "0")}</span> : null}
        <div><h3 className="site-display text-[26px]">{step.name}</h3><Body className="mt-3 max-w-[640px]">{step.description}</Body></div>
      </li>)}
    </ol>
  </Section>;
}
