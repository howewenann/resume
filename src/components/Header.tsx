import { siteCopy } from '../config/siteCopy';
import type { ParsedCvSection } from '../utils/cvParser';

interface HeaderProps {
  sections: ParsedCvSection[];
  activeSectionId: string;
  showBrand: boolean;
}

const SHORT_LABEL_MAP: Record<string, string> = {
  Certifications: 'Certs',
};

export function Header({ sections, activeSectionId, showBrand }: HeaderProps) {
  return (
    <header className="no-print tone-hero sticky top-0 z-30 border-b border-border bg-bg/92 backdrop-blur-md">
      {/* Single clean row on desktop with centered section nav */}
      <div className="mx-auto flex h-13 max-w-[1080px] items-center justify-between px-4 sm:h-14 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4">
        {/* Wordmark — always visible on mobile; fades in on desktop after hero name scrolls away */}
        <a
          href="#summary"
          className={`justify-self-start whitespace-nowrap shrink-0 text-[15px] font-semibold tracking-tight text-fg transition-opacity duration-200 hover:text-accent ${
            showBrand
              ? 'opacity-100'
              : 'opacity-100 md:pointer-events-none md:opacity-0'
          }`}
        >
          {siteCopy.brandName}
        </a>

        {/* Desktop CV section anchors */}
        <nav
          aria-label="CV sections"
          className="hidden md:flex items-center justify-self-center gap-5 lg:gap-6"
        >
          {sections.map((section) => {
            const isActive = activeSectionId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? 'location' : undefined}
                className={`relative whitespace-nowrap shrink-0 py-1 text-[13px] font-medium transition-colors ${
                  isActive ? 'text-fg' : 'text-fg-subtle hover:text-fg'
                }`}
              >
                {section.navLabel}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 -bottom-[17px] h-[2px] bg-accent transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <div className="hidden md:block" aria-hidden="true" />
      </div>

      {/* Mobile-only wrapping CV section links — zero horizontal clipping */}
      {sections.length > 0 && (
        <nav
          aria-label="CV sections mobile"
          className="border-t border-border/75 bg-bg/95 md:hidden"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5">
            {sections.map((section) => {
              const isActive = activeSectionId === section.id;
              const shortLabel =
                SHORT_LABEL_MAP[section.navLabel] ?? section.navLabel;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className={`whitespace-nowrap shrink-0 text-[12px] font-medium transition-colors ${
                    isActive
                      ? 'text-accent'
                      : 'text-fg-subtle hover:text-fg'
                  }`}
                >
                  {shortLabel}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}

