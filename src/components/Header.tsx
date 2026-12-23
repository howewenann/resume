import type { ParsedCvSection } from '../utils/cvParser';

interface HeaderProps {
  sections: ParsedCvSection[];
  activeSectionId: string;
}

const SHORT_LABEL_MAP: Record<string, string> = {
  Certifications: 'Certs',
};

export function Header({ sections, activeSectionId }: HeaderProps) {
  return (
    <header className="no-print tone-hero sticky top-0 z-30 border-b border-border bg-bg/92 backdrop-blur-md">
      <div className="mx-auto max-w-[1080px] px-4 sm:px-8">
        {/* Desktop: single clean centered row */}
        <nav
          aria-label="CV sections"
          className="hidden h-14 items-center justify-center gap-7 md:flex"
        >
          {sections.map((section) => {
            const isActive = activeSectionId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? 'location' : undefined}
                className={`relative flex h-full items-center whitespace-nowrap shrink-0 text-[0.9375rem] font-medium transition-colors ${
                  isActive ? 'text-fg' : 'text-fg-subtle hover:text-fg'
                }`}
              >
                {section.navLabel}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-accent transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Mobile: single compact wrapping centered row — zero horizontal clipping */}
        {sections.length > 0 && (
          <nav
            aria-label="CV sections mobile"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-3 md:hidden"
          >
            {sections.map((section) => {
              const isActive = activeSectionId === section.id;
              const shortLabel =
                SHORT_LABEL_MAP[section.navLabel] ?? section.navLabel;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={`whitespace-nowrap shrink-0 text-[0.875rem] font-medium transition-colors ${
                    isActive
                      ? 'text-accent'
                      : 'text-fg-subtle hover:text-fg'
                  }`}
                >
                  {shortLabel}
                </a>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}


