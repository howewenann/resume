import { useState } from 'react';
import { Check, Copy, Globe, Mail, Phone, User } from 'lucide-react';
import { siteCopy } from '../config/siteCopy';
import type { ContactEntry, ParsedCvHeader } from '../utils/cvParser';
import { ResumeMarkdown } from './ResumeMarkdown';

interface HeroHeaderProps {
  header: ParsedCvHeader;
  summaryId?: string;
  summaryMarkdown?: string;
}

function getContactIcon(label: string) {
  const key = label.trim().toLowerCase();
  if (key === 'email') return Mail;
  if (key === 'phone') return Phone;
  return Globe;
}

function ContactRowItem({
  contact,
  copiedEmail,
  onCopyEmail,
}: {
  contact: ContactEntry;
  copiedEmail: boolean;
  onCopyEmail: (email: string) => void;
}) {
  const key = contact.label.trim().toLowerCase();
  const isEmail = key === 'email';
  const isPhone = key === 'phone';
  const Icon = getContactIcon(contact.label);
  const compactText = isEmail || isPhone ? contact.value : contact.label;

  return (
    <div className="inline-flex min-w-0 items-center gap-1.5 print:inline">
      {contact.href ? (
        <a
          href={contact.href}
          target={contact.external ? '_blank' : undefined}
          rel={contact.external ? 'noopener noreferrer' : undefined}
          className="inline-flex items-center gap-1.5 text-[0.9375rem] font-medium text-fg-muted transition-colors hover:text-accent print:text-[8.75pt]"
        >
          <Icon
            className="no-print h-4 w-4 shrink-0 text-accent/85"
            aria-hidden="true"
          />
          <span className="truncate print:hidden">{compactText}</span>
          <span className="hidden print:inline">
            {contact.label}: {contact.value}
          </span>
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-[0.9375rem] text-fg-muted">
          <Icon
            className="no-print h-4 w-4 shrink-0 text-accent/85"
            aria-hidden="true"
          />
          <span>{contact.value}</span>
        </span>
      )}

      {isEmail && (
        <button
          type="button"
          onClick={() => onCopyEmail(contact.value)}
          aria-label={
            copiedEmail
              ? siteCopy.ui.copiedEmailLabel
              : siteCopy.ui.copyEmailLabel
          }
          title={
            copiedEmail
              ? siteCopy.ui.copiedEmailLabel
              : siteCopy.ui.copyEmailLabel
          }
          className="no-print inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-fg-subtle transition-colors hover:bg-surface-muted hover:text-accent cursor-pointer"
        >
          {copiedEmail ? (
            <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}

export function HeroHeader({
  header,
  summaryId,
  summaryMarkdown,
}: HeroHeaderProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = Boolean(siteCopy.profilePhotoUrl) && !photoFailed;

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Ignore clipboard permission errors silently.
    }
  };

  return (
    <section
      id={summaryId ?? 'top'}
      aria-label="Profile overview"
      className="tone-hero relative scroll-mt-24 overflow-hidden border-b border-border bg-bg text-fg print:overflow-visible print:border-b print:bg-white print:pb-4"
    >
      {/* Subtle obsidian-cyan drafting grid + atmospheric top-right glow */}
      <div
        aria-hidden="true"
        className="hero-backdrop pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto max-w-[1080px] px-4 pb-9 pt-8 sm:px-8 sm:pb-12 sm:pt-12 print:max-w-none print:px-0 print:pb-4 print:pt-0">
        {/* Anchored portrait + name/title header lockup */}
        <div className="flex items-center gap-3 sm:gap-7 print:gap-5">
          <div
            className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-36 sm:w-36 print:h-16 print:w-16 ${
              showPhoto
                ? 'ring-2 ring-accent/45 ring-offset-4 ring-offset-bg print:ring-0 print:ring-offset-0'
                : 'border border-dashed border-accent/45 ring-1 ring-border/70 ring-offset-4 ring-offset-bg print:hidden'
            }`}
          >
            {showPhoto ? (
              <img
                src={siteCopy.profilePhotoUrl}
                alt={siteCopy.profilePhotoAlt}
                referrerPolicy="no-referrer"
                onError={() => setPhotoFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div
                aria-label="Photo placeholder"
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-fg-subtle"
              >
                <User
                  className="h-5 w-5 text-accent/75 sm:h-7 sm:w-7"
                  aria-hidden="true"
                />
                <span className="font-mono text-[9.5px] font-medium tracking-[0.03em] sm:text-[10.5px]">
                  {siteCopy.profileInitials}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <h1 className="text-balance text-[clamp(1.2rem,5.2vw,1.5rem)] sm:text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.035em] sm:tracking-[-0.03em] text-fg print:text-[20pt]">
              {header.name}
            </h1>

            {header.title && (
              <p className="mt-1.5 text-[clamp(0.92rem,3.6vw,1.05rem)] sm:mt-2.5 sm:text-[clamp(1.05rem,1.9vw,1.35rem)] font-semibold leading-snug tracking-[-0.01em] text-accent print:mt-1 print:text-[11pt] print:text-fg-muted">
                {header.title}
              </p>
            )}
          </div>
        </div>

        {/* Summary spanning full container width to align with sections below */}
        {summaryMarkdown && (
          <div className="mt-6 text-[1rem] leading-[1.65] text-fg-muted print:mt-3 print:text-[9.5pt]">
            <ResumeMarkdown markdown={summaryMarkdown} fullWidth />
          </div>
        )}

        {/* Compact single-strip contact bar */}
        {header.contacts.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-4 print:mt-3 print:gap-x-4 print:gap-y-1 print:border-t-0 print:pt-0">
            {header.contacts.map((contact) => (
              <ContactRowItem
                key={contact.label}
                contact={contact}
                copiedEmail={copiedEmail}
                onCopyEmail={(email) => void handleCopyEmail(email)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
