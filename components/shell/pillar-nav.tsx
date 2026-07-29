'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const PILLARS = [
  {
    href: '/onboarding',
    label: 'Onboarding and Adoption',
    match: '/onboarding'
  },
  {
    href: '/performance/data-setup',
    label: 'Performance and Analysis',
    match: '/performance'
  },
  {
    href: '/recommendations',
    label: 'Recommendations and Optimization',
    match: '/recommendations'
  },
  {
    href: '/success',
    label: 'Success and Support',
    match: '/success'
  }
] as const;

export function PillarNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Product pillars"
      className="border-b border-br-border bg-br-white print:hidden"
    >
      <div className="mx-auto flex w-full max-w-content gap-1 overflow-x-auto px-4 py-2 sm:px-6">
        {PILLARS.map((pillar) => {
          const active = pathname === pillar.match || pathname.startsWith(`${pillar.match}/`);
          return (
            <Link
              key={pillar.href}
              href={pillar.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-br-ink focus-visible:ring-offset-2',
                active
                  ? 'bg-br-yellow/70 text-br-ink'
                  : 'text-br-muted hover:bg-br-surface hover:text-br-ink'
              )}
            >
              <span
                className={cn(
                  'mr-2 inline-block h-2 w-2 rounded-full',
                  active ? 'bg-br-ink' : 'bg-br-border'
                )}
                aria-hidden="true"
              />
              {pillar.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
