/** Calm placeholder for a Business section that is next in the build order: a serif line, one helper line, one way back. */
import { Link } from "@tanstack/react-router";

import { bizLink } from "./ui";

export function SettingUp({ title, line }: { title: string; line: string }) {
  return (
    <div className="mx-auto max-w-[1200px] pb-8">
      <h1 className="truncate font-display text-[36px] leading-tight text-home-ink lg:text-[40px]">{title}</h1>
      <div className="mt-12 max-w-md rounded-[20px] border border-home-line bg-home-surface px-8 py-10">
        <p className="font-display text-[22px] leading-snug text-home-ink">This section is being set up.</p>
        <p className="mt-2 text-[15px] text-home-ink-muted">{line}</p>
        <Link to="/business" className={`${bizLink} -ml-2 mt-4`}>Back to Overview</Link>
      </div>
    </div>
  );
}
