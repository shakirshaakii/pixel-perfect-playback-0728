/** The five footer variants. */
import { Logo, useSite } from "./context";

export function SiteFooter() {
  const { template, content, navigate } = useSite();
  const year = new Date().getFullYear();
  const soft = { color: "var(--s-soft)" };
  const line = { borderColor: "color-mix(in oklab, var(--s-ink) 12%, transparent)" };
  const social = content.socials.join(" · ");

  switch (template.dna.footer) {
    case "columns":
      return (
        <footer className="border-t px-6 py-14 @3xl:px-12 @5xl:px-20" style={line}>
          <div className="mx-auto grid max-w-[1120px] gap-10 @3xl:grid-cols-4">
            <div><Logo /><p className="mt-4 text-[13px] leading-6" style={soft}>Wedding photography · {content.location}</p></div>
            <ul className="space-y-2 text-[14px]">{template.pages.map((p) => <li key={p}><a href="#" onClick={(event) => { event.preventDefault(); navigate(p); }}>{p}</a></li>)}</ul>
            <ul className="space-y-2 text-[14px]"><li>{content.email}</li><li>{content.phone}</li><li>{content.address}</li></ul>
            <ul className="space-y-2 text-[14px]">{content.socials.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <p className="mx-auto mt-12 max-w-[1120px] text-[12px]" style={soft}>© {year} {content.studio}</p>
        </footer>
      );
    case "minimal":
      return (
        <footer className="border-t px-6 py-8 text-center text-[12px] @3xl:px-12" style={{ ...line, ...soft }}>
          {content.studio} · © {year} · {content.instagram} · {content.email}
        </footer>
      );
    case "statement":
      return (
        <footer className="px-6 pb-10 pt-20 @3xl:px-12 @5xl:px-20">
          <p className="site-display text-[48px] leading-[0.95] @3xl:text-[96px]">Let’s tell your story.</p>
          <p className="mt-6 break-words text-[18px] underline underline-offset-8 @3xl:text-[22px]">{content.email}</p>
          <div className="mt-16 flex flex-col gap-2 border-t pt-6 text-[12px] @3xl:flex-row @3xl:justify-between" style={{ ...line, ...soft }}>
            <span>© {year} {content.studio}</span><span>{social}</span>
          </div>
        </footer>
      );
    case "band":
      return (
        <footer className="px-6 py-16 text-center" style={{ background: "var(--s-ink)", color: "var(--s-bg)" }}>
          <Logo className="text-[30px]" />
          <p className="site-label mt-6 text-[11px] uppercase tracking-[0.28em] opacity-80">{social}</p>
          <p className="mt-8 text-[12px] opacity-60">© {year} {content.studio} · {content.email}</p>
        </footer>
      );
    case "signature":
      return (
        <footer className="border-t px-6 py-16 text-center @3xl:px-12" style={line}>
          <p className="site-display text-[40px] italic leading-none @3xl:text-[56px]" style={{ color: "var(--s-accent)" }}>{content.photographer}</p>
          <p className="mt-4 text-[13px]" style={soft}>With love, from {content.location}</p>
          <p className="site-label mt-8 text-[11px] uppercase tracking-[0.26em]">{social}</p>
          <p className="mt-6 text-[12px]" style={soft}>© {year} {content.studio}</p>
        </footer>
      );
  }
}
