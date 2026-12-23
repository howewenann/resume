export interface ContactEntry {
  label: string;
  value: string;
  href: string | null;
  external: boolean;
}

export interface ParsedCvHeader {
  name: string;
  title: string;
  contacts: ContactEntry[];
}

export interface ParsedCvSection {
  id: string;
  heading: string;
  navLabel: string;
  markdown: string;
}

export interface ParsedCv {
  header: ParsedCvHeader;
  sections: ParsedCvSection[];
}

export interface SkillGroup {
  title: string;
  items: string[];
}

export interface ExperienceRole {
  company: string;
  roleTitle: string;
  dateRange: string;
  bodyMarkdown: string;
  focusAreas: string[];
}

export interface EducationItem {
  institution: string;
  dateRange: string;
  details: string;
}

export interface CertificationItem {
  name: string;
  date: string;
}

const NAV_LABEL_MAP: Record<string, string> = {
  'professional summary': 'Summary',
  summary: 'Summary',
  skills: 'Skills',
  'professional experience': 'Experience',
  experience: 'Experience',
  education: 'Education',
  'certifications / courses': 'Certifications',
  certifications: 'Certifications',
  courses: 'Certifications',
};

function slugifyHeading(heading: string): string {
  const normalized = heading.trim().toLowerCase();
  if (NAV_LABEL_MAP[normalized]) {
    return NAV_LABEL_MAP[normalized].toLowerCase();
  }
  return normalized
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getNavLabel(heading: string): string {
  const normalized = heading.trim().toLowerCase();
  return NAV_LABEL_MAP[normalized] ?? heading.trim();
}

function buildContactHref(
  label: string,
  rawValue: string
): {
  href: string | null;
  external: boolean;
} {
  const key = label.trim().toLowerCase();
  const value = rawValue.trim();

  if (key === 'email' || (value.includes('@') && !value.includes('/'))) {
    return { href: `mailto:${value}`, external: false };
  }

  if (key === 'phone') {
    const cleaned = value.replace(/[^+\d]/g, '');
    return { href: cleaned ? `tel:${cleaned}` : null, external: false };
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return { href: value, external: true };
  }

  if (
    key === 'linkedin' ||
    key === 'github' ||
    key === 'medium' ||
    key === 'website' ||
    key === 'portfolio' ||
    /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(value)
  ) {
    return { href: `https://${value}`, external: true };
  }

  return { href: null, external: false };
}

function parseHeaderBlock(block: string): ParsedCvHeader {
  const lines = block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let name = '';
  let title = '';
  const contacts: ContactEntry[] = [];

  for (const line of lines) {
    if (line.startsWith('# ')) {
      name = line.replace(/^#\s+/, '').trim();
      continue;
    }

    const boldTitleMatch = line.match(/^\*\*(.+?)\*\*$/);
    if (!title && boldTitleMatch) {
      title = boldTitleMatch[1].trim();
      continue;
    }

    const contactMatch = line.match(/^([A-Za-z][A-Za-z\s/&'-]+?):\s*(.+)$/);
    if (contactMatch) {
      const label = contactMatch[1].trim();
      const value = contactMatch[2].trim();
      const { href, external } = buildContactHref(label, value);
      contacts.push({ label, value, href, external });
    }
  }

  return { name, title, contacts };
}

/**
 * Losslessly splits `cv_public.md` into its header block and `##` sections
 * so each section retains the exact original Markdown wording and formatting.
 */
export function parseCvMarkdown(rawMarkdown: string): ParsedCv {
  const normalized = rawMarkdown.replace(/\r\n/g, '\n').trim();
  const parts = normalized.split(/(?=^##\s+)/m);

  const headerPart = parts[0]?.startsWith('## ') ? '' : (parts.shift() ?? '');
  const header = parseHeaderBlock(headerPart);

  const usedIds = new Set<string>();
  const sections: ParsedCvSection[] = [];

  for (const part of parts) {
    const match = part.match(/^##\s+(.+)\n?([\s\S]*)$/);
    if (!match) continue;

    const heading = match[1].trim();
    const markdown = match[2].trim();
    let id = slugifyHeading(heading);

    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) {
        suffix += 1;
      }
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    sections.push({
      id,
      heading,
      navLabel: getNavLabel(heading),
      markdown,
    });
  }

  return { header, sections };
}

/**
 * Parses `- **Category:** item 1, item 2` skill lines for structured grid rendering.
 * Returns null if any line doesn't match, triggering verbatim Markdown fallback.
 */
export function parseSkillsSection(markdown: string): SkillGroup[] | null {
  const lines = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const groups: SkillGroup[] = [];
  for (const line of lines) {
    const match = line.match(/^-\s+\*\*(.+?):\*\*\s*(.+)$/);
    if (!match) return null;
    const title = match[1].trim();
    const items = match[2]
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (items.length === 0) return null;
    groups.push({ title, items });
  }

  return groups;
}

/**
 * Parses `### Company, Title` + `*Date Range*` + Markdown bullets.
 * Preserves body Markdown verbatim (including nested bullet lists).
 */
export function parseExperienceSection(
  markdown: string
): ExperienceRole[] | null {
  const blocks = markdown
    .split(/(?=^###\s+)/m)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0 || !blocks.every((b) => b.startsWith('### '))) {
    return null;
  }

  const roles: ExperienceRole[] = [];

  for (const block of blocks) {
    const lines = block.split('\n');
    const headingLine = lines[0]?.replace(/^###\s+/, '').trim() ?? '';
    const commaIdx = headingLine.indexOf(',');
    const company =
      commaIdx >= 0 ? headingLine.slice(0, commaIdx).trim() : headingLine;
    const roleTitle =
      commaIdx >= 0 ? headingLine.slice(commaIdx + 1).trim() : '';

    let cursor = 1;
    while (cursor < lines.length && lines[cursor].trim() === '') {
      cursor += 1;
    }

    let dateRange = '';
    const possibleDate = lines[cursor]?.trim() ?? '';
    const dateMatch = possibleDate.match(/^\*(.+?)\*$/);
    if (dateMatch) {
      dateRange = dateMatch[1].trim();
      cursor += 1;
    }

    const bodyMarkdown = lines.slice(cursor).join('\n').trim();
    const focusAreas: string[] = [];
    for (const bodyLine of lines.slice(cursor)) {
      const leadMatch = bodyLine.match(/^-\s+\*\*(.+?)\.*\*\*/);
      if (leadMatch) {
        focusAreas.push(leadMatch[1].replace(/\.+$/, '').trim());
      }
    }

    roles.push({
      company,
      roleTitle,
      dateRange,
      bodyMarkdown,
      focusAreas,
    });
  }

  return roles;
}

/**
 * Parses `- **Institution** (Date): Details` lines for academic card rendering.
 */
export function parseEducationSection(
  markdown: string
): EducationItem[] | null {
  const lines = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const items: EducationItem[] = [];
  for (const line of lines) {
    const match = line.match(/^-\s+\*\*(.+?)\*\*\s*\((.+?)\):\s*(.+)$/);
    if (!match) return null;
    items.push({
      institution: match[1].trim(),
      dateRange: match[2].trim(),
      details: match[3].trim(),
    });
  }

  return items;
}

/**
 * Parses `- Certification Name, Month Year` lines for a tabular ledger view.
 */
export function parseCertificationsSection(
  markdown: string
): CertificationItem[] | null {
  const lines = markdown
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const items: CertificationItem[] = [];
  for (const line of lines) {
    const match = line.match(/^-\s+(.+),\s*([A-Z][a-z]{2}\s+\d{4})$/);
    if (!match) return null;
    items.push({
      name: match[1].trim(),
      date: match[2].trim(),
    });
  }

  return items;
}
