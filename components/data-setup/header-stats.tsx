import { Card, CardContent } from '@/components/ui/card';
import { SourceTooltip } from '@/components/provenance/source-tooltip';
import type { HeaderStats } from '@/lib/derive';
import { cn } from '@/lib/utils';

interface HeaderStatsProps {
  stats: HeaderStats;
}

const STATS = [
  {
    key: 'events',
    label: 'Event types tracked',
    provenance:
      'Counted from every event type defined in your project schema — both SDK-collected and manually defined.'
  },
  {
    key: 'properties',
    label: 'Customer properties defined',
    provenance:
      'Counted from customer attributes defined in your project, compared with your property ceiling.'
  },
  {
    key: 'identifiers',
    label: 'Identifiers configured',
    provenance:
      'Read from your customer identity configuration — the IDs used to recognise the same person across visits.'
  },
  {
    key: 'catalogs',
    label: 'Catalogs connected',
    provenance:
      'Read from product catalogues linked to this project for recommendations and merchandising.'
  },
  {
    key: 'projects',
    label: 'Projects',
    provenance:
      'Number of Engagement projects visible under this client workspace.'
  }
] as const;

export function HeaderStatsSection({ stats }: HeaderStatsProps) {
  const values: Record<(typeof STATS)[number]['key'], React.ReactNode> = {
    events: stats.eventTypes,
    properties: (
      <span>
        {stats.propertiesDefined}
        <span
          className={cn(
            'mt-1 block text-xs font-medium',
            stats.propertiesNearLimit ? 'text-br-warning' : 'text-br-muted'
          )}
        >
          {stats.propertiesDefined} of {stats.propertyCeiling} used
          {stats.propertiesNearLimit ? ' — nearing the ceiling' : ''}
        </span>
      </span>
    ),
    identifiers: stats.identifiersConfigured,
    catalogs: stats.catalogsConnected,
    projects: stats.projects
  };

  return (
    <section aria-labelledby="header-stats-heading" className="print:break-inside-avoid">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="header-stats-heading" className="font-display text-2xl font-semibold">
          Current data setup
        </h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STATS.map((stat) => (
          <Card key={stat.key}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-br-muted">
                  {stat.label}
                </p>
                <SourceTooltip explanation={stat.provenance} />
              </div>
              <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">
                {values[stat.key]}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
