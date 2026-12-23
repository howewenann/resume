import { Code2, Cpu, Layers, Wrench } from 'lucide-react';
import type { SkillGroup } from '../utils/cvParser';

interface SkillsGridProps {
  groups: SkillGroup[];
}

function getGroupIcon(title: string, index: number) {
  const key = title.toLowerCase();
  if (key.includes('programming') || key.includes('data')) return Code2;
  if (key.includes('genai') || key.includes('agent')) return Layers;
  if (key.includes('machine') || key.includes('nlp')) return Cpu;
  if (key.includes('engineering') || key.includes('app')) return Wrench;
  const fallback = [Code2, Layers, Cpu, Wrench];
  return fallback[index % fallback.length];
}

export function SkillsGrid({ groups }: SkillsGridProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface print:rounded-none print:border-0 print:bg-transparent">
      <dl className="divide-y divide-border/80">
        {groups.map((group, index) => {
          const Icon = getGroupIcon(group.title, index);
          return (
            <div
              key={group.title}
              className="grid grid-cols-1 gap-2 px-5 py-4 transition-colors hover:bg-surface-muted/45 md:grid-cols-12 md:items-baseline md:gap-6 sm:px-6 print:grid-cols-12 print:px-0 print:py-1.5"
            >
              <dt className="flex min-w-0 items-center gap-2.5 md:col-span-4 print:col-span-4">
                <Icon
                  className="h-4 w-4 shrink-0 text-accent print:hidden"
                  aria-hidden="true"
                />
                <span className="text-[1rem] font-semibold leading-snug text-fg print:text-[9.5pt]">
                  {group.title}
                </span>
              </dt>

              <dd className="min-w-0 md:col-span-8 print:col-span-8">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[0.975rem] leading-[1.65] text-fg-muted print:text-[9pt] print:leading-[1.45]">
                  {group.items.map((item, itemIdx) => (
                    <span
                      key={item}
                      className="inline-flex items-baseline gap-2 break-words"
                    >
                      <span>{item}</span>
                      {itemIdx < group.items.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-accent/55 print:text-fg-subtle"
                        >
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
