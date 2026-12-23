import type { ExperienceRole } from '../utils/cvParser';
import { ResumeMarkdown } from './ResumeMarkdown';

interface ExperienceTimelineProps {
  heading: string;
  headingId: string;
  roles: ExperienceRole[];
}

export function ExperienceTimeline({
  heading,
  headingId,
  roles,
}: ExperienceTimelineProps) {
  return (
    <div>
      <h2
        id={headingId}
        className="mb-7 text-[clamp(1.5rem,2.5vw,1.9rem)] font-bold tracking-[-0.025em] text-fg print:mb-3 print:text-[12pt]"
      >
        {heading}
      </h2>

      {/* Exact 3-track desktop grid guarantees pixel-perfect rail alignment at every width */}
      <div className="space-y-6 md:space-y-0 print:space-y-3.5">
        {roles.map((role, index) => {
          const isFirst = index === 0;
          const isLast = index === roles.length - 1;

          return (
            <article
              key={`${role.company}-${role.dateRange}`}
              className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_2rem_minmax(0,2.2fr)] md:gap-x-4 md:gap-y-0 print:block"
            >
              {/* Left track: Date + Company + Title */}
              <div className="md:pb-8 md:pr-2 print:pb-0 print:pr-0">
                <div className="md:sticky md:top-24">
                  {role.dateRange && (
                    <p className="font-mono text-[0.84rem] font-medium tabular-nums text-accent print:text-[8.25pt] print:text-fg-subtle">
                      {role.dateRange}
                    </p>
                  )}

                  <h3 className="mt-1 text-[1.1875rem] font-semibold leading-snug tracking-[-0.015em] text-fg print:mt-0.5 print:text-[10.5pt]">
                    {role.company}
                  </h3>

                  {role.roleTitle && (
                    <p className="mt-0.5 text-[0.975rem] font-medium text-fg-muted print:text-[9.25pt]">
                      {role.roleTitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Center track: Architectural vertical rail + geometric square node */}
              <div
                aria-hidden="true"
                className="hidden md:flex relative flex-col items-center print:hidden"
              >
                <span
                  className={`h-[0.45rem] w-px shrink-0 ${
                    isFirst ? 'bg-transparent' : 'bg-border-strong/75'
                  }`}
                />
                <span className="h-2.5 w-2.5 shrink-0 border border-accent bg-bg" />
                <span
                  className={`w-px flex-1 ${
                    isLast ? 'bg-transparent' : 'bg-border-strong/75'
                  }`}
                />
              </div>

              {/* Right track: Verbatim experience Markdown */}
              <div className="md:pb-8 print:mt-1.5 print:pb-0">
                <div className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40 sm:p-6 print:rounded-none print:border-0 print:bg-transparent print:p-0">
                  <ResumeMarkdown markdown={role.bodyMarkdown} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
