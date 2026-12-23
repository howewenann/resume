import type { CertificationItem, EducationItem } from '../utils/cvParser';

interface EducationGridProps {
  items: EducationItem[];
}

export function EducationGrid({ items }: EducationGridProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface print:rounded-none print:border-0 print:bg-transparent">
      <ul className="divide-y divide-border/80">
        {items.map((item) => (
          <li
            key={`${item.institution}-${item.dateRange}`}
            className="grid grid-cols-1 gap-1.5 px-5 py-5 transition-colors hover:bg-surface-muted/45 md:grid-cols-12 md:items-baseline md:gap-6 sm:px-6 print:grid-cols-12 print:px-0 print:py-2"
          >
            <span className="shrink-0 font-mono text-[0.84rem] font-medium tabular-nums text-accent md:col-span-3 print:col-span-3 print:text-[8.25pt] print:text-fg-subtle">
              {item.dateRange}
            </span>
            <div className="min-w-0 md:col-span-9 print:col-span-9">
              <h3 className="text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] text-fg print:text-[10pt]">
                {item.institution}
              </h3>
              <p className="mt-1 text-[0.975rem] leading-[1.65] text-fg-muted print:mt-0.5 print:text-[9pt] print:leading-[1.4]">
                {item.details}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CertificationsLedgerProps {
  items: CertificationItem[];
}

export function CertificationsLedger({ items }: CertificationsLedgerProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface print:rounded-none print:border-0 print:bg-transparent">
      <ul className="divide-y divide-border/80">
        {items.map((item) => (
          <li
            key={`${item.name}-${item.date}`}
            className="flex flex-col gap-0.5 px-5 py-3.5 transition-colors hover:bg-surface-muted/45 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 print:flex-row print:justify-between print:px-0 print:py-1"
          >
            <span className="text-[1rem] font-medium text-fg print:text-[9.25pt]">
              {item.name}
            </span>
            <span className="shrink-0 font-mono text-[0.84rem] tabular-nums text-accent print:text-[8.5pt] print:text-fg-subtle">
              {item.date}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
