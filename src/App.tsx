/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import rawCvMarkdown from '../cv_public.md?raw';
import {
  CertificationsLedger,
  EducationGrid,
} from './components/CredentialsSections';
import { ExperienceTimeline } from './components/ExperienceTimeline';
import { Header } from './components/Header';
import { HeroHeader } from './components/HeroHeader';
import { MiriChat } from './components/MiriChat';
import { ResumeMarkdown } from './components/ResumeMarkdown';
import { SkillsGrid } from './components/SkillsGrid';
import { siteCopy } from './config/siteCopy';
import {
  parseCertificationsSection,
  parseCvMarkdown,
  parseEducationSection,
  parseExperienceSection,
  parseSkillsSection,
} from './utils/cvParser';

export default function App() {
  const cv = useMemo(() => parseCvMarkdown(rawCvMarkdown), []);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    cv.sections[0]?.id ?? ''
  );
  const [showHeaderBrand, setShowHeaderBrand] = useState(false);

  const summarySection = useMemo(
    () => cv.sections.find((section) => section.id === 'summary'),
    [cv.sections]
  );

  const bodySections = useMemo(
    () => cv.sections.filter((section) => section.id !== 'summary'),
    [cv.sections]
  );

  useEffect(() => {
    if (cv.sections.length === 0) return;

    const handleScroll = () => {
      const heroNameEl = document.getElementById('hero-name');
      if (heroNameEl) {
        setShowHeaderBrand(heroNameEl.getBoundingClientRect().bottom < 64);
      }

      const offset = 136;
      let current = cv.sections[0].id;
      for (const section of cv.sections) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= offset) {
          current = section.id;
        }
      }
      setActiveSectionId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [cv.sections]);

  return (
    <div className="min-h-dvh text-fg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-accent-fg"
      >
        Skip to content
      </a>

      <Header
        sections={cv.sections}
        activeSectionId={activeSectionId}
        showBrand={showHeaderBrand}
      />

      <main id="main-content" className="print:pb-0">
        <article>
          <HeroHeader
              header={cv.header}
              summaryId={summarySection?.id}
              summaryMarkdown={summarySection?.markdown}
            />

            <div className="divide-y divide-border/80">
              {bodySections.map((section) => {
                if (section.id === 'skills') {
                  const skillGroups = parseSkillsSection(section.markdown);
                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      aria-labelledby={`${section.id}-heading`}
                      className="scroll-mt-24 py-10 sm:py-12 print:py-4"
                    >
                      <div className="mx-auto max-w-[1080px] px-5 sm:px-8 print:max-w-none print:px-0">
                        <h2
                          id={`${section.id}-heading`}
                          className="mb-6 text-[clamp(1.375rem,2.2vw,1.75rem)] font-bold tracking-[-0.025em] text-fg print:mb-2.5 print:text-[12pt]"
                        >
                          {section.heading}
                        </h2>
                        {skillGroups ? (
                          <SkillsGrid groups={skillGroups} />
                        ) : (
                          <ResumeMarkdown markdown={section.markdown} />
                        )}
                      </div>
                    </section>
                  );
                }

                if (section.id === 'experience') {
                  const roles = parseExperienceSection(section.markdown);
                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      aria-labelledby={`${section.id}-heading`}
                      className="scroll-mt-24 bg-band-alt py-10 sm:py-14 print:bg-transparent print:py-4"
                    >
                      <div className="mx-auto max-w-[1080px] px-5 sm:px-8 print:max-w-none print:px-0">
                        {roles ? (
                          <ExperienceTimeline
                            heading={section.heading}
                            headingId={`${section.id}-heading`}
                            roles={roles}
                          />
                        ) : (
                          <>
                            <h2
                              id={`${section.id}-heading`}
                              className="mb-6 text-[clamp(1.375rem,2.2vw,1.75rem)] font-bold tracking-[-0.025em] text-fg print:mb-2.5 print:text-[12pt]"
                            >
                              {section.heading}
                            </h2>
                            <ResumeMarkdown markdown={section.markdown} />
                          </>
                        )}
                      </div>
                    </section>
                  );
                }

                if (section.id === 'education') {
                  const items = parseEducationSection(section.markdown);
                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      aria-labelledby={`${section.id}-heading`}
                      className="scroll-mt-24 py-10 sm:py-14 print:py-4"
                    >
                      <div className="mx-auto max-w-[1080px] px-5 sm:px-8 print:max-w-none print:px-0">
                        <h2
                          id={`${section.id}-heading`}
                          className="mb-6 text-[clamp(1.375rem,2.2vw,1.75rem)] font-bold tracking-[-0.025em] text-fg print:mb-2.5 print:text-[12pt]"
                        >
                          {section.heading}
                        </h2>
                        {items ? (
                          <EducationGrid items={items} />
                        ) : (
                          <ResumeMarkdown markdown={section.markdown} />
                        )}
                      </div>
                    </section>
                  );
                }

                if (section.id === 'certifications') {
                  const items = parseCertificationsSection(section.markdown);
                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      aria-labelledby={`${section.id}-heading`}
                      className="scroll-mt-24 bg-band-alt py-10 sm:py-14 print:bg-transparent print:py-4"
                    >
                      <div className="mx-auto max-w-[1080px] px-5 sm:px-8 print:max-w-none print:px-0">
                        <h2
                          id={`${section.id}-heading`}
                          className="mb-6 text-[clamp(1.375rem,2.2vw,1.75rem)] font-bold tracking-[-0.025em] text-fg print:mb-2.5 print:text-[12pt]"
                        >
                          {section.heading}
                        </h2>
                        {items ? (
                          <CertificationsLedger items={items} />
                        ) : (
                          <ResumeMarkdown markdown={section.markdown} />
                        )}
                      </div>
                    </section>
                  );
                }

                return (
                  <section
                    key={section.id}
                    id={section.id}
                    aria-labelledby={`${section.id}-heading`}
                    className="scroll-mt-24 py-10 sm:py-14 print:py-4"
                  >
                    <div className="mx-auto max-w-[1080px] px-5 sm:px-8 print:max-w-none print:px-0">
                      <h2
                        id={`${section.id}-heading`}
                        className="mb-6 text-[clamp(1.375rem,2.2vw,1.75rem)] font-bold tracking-[-0.025em] text-fg print:mb-2.5 print:text-[12pt]"
                      >
                        {section.heading}
                      </h2>
                      <ResumeMarkdown markdown={section.markdown} />
                    </div>
                  </section>
                );
              })}
          </div>
        </article>

        <footer className="no-print tone-hero border-t border-border bg-bg text-fg-subtle">
          <div className="mx-auto flex max-w-[1080px] flex-col gap-1 px-5 pb-20 pt-7 text-[12.5px] sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pb-8 sm:pr-44">
            <p className="text-fg-muted">
              © {new Date().getFullYear()} {siteCopy.footer.copyrightName}
            </p>
            <p className="font-mono text-[11.5px] text-fg-subtle">
              {siteCopy.footer.sourceNote}
            </p>
          </div>
        </footer>
      </main>

      <MiriChat />
    </div>
  );
}
