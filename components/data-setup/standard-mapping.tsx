import { CheckCircle2, CircleAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SourceTooltip } from '@/components/provenance/source-tooltip';
import { STANDARD_CUSTOMER_ATTRIBUTES } from '@/lib/constants/standard-events';
import type { MappingCoverageItem } from '@/lib/derive';
import type { Snapshot } from '@/lib/types/snapshot';
import { cn } from '@/lib/utils';

interface StandardMappingProps {
  mappedCount: number;
  total: number;
  items: MappingCoverageItem[];
  customerProperties: Snapshot['mapping']['customer_properties'];
}

export function StandardMappingSection({
  mappedCount,
  total,
  items,
  customerProperties
}: StandardMappingProps) {
  return (
    <section aria-labelledby="mapping-heading" className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 id="mapping-heading" className="font-display text-xl font-semibold">
          Standard schema mapping
        </h2>
        <SourceTooltip explanation="Read from your project's data mapping configuration — how your tracked events and attributes line up with Bloomreach's standard ecommerce schema." />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
            <span>
              {mappedCount} of {total} standard events mapped
            </span>
            <SourceTooltip explanation="Each standard ecommerce event is checked against your project's mapping. Unmapped events are listed first because they block automations." />
          </CardTitle>
          <p className="text-sm text-br-muted">
            Unmapped events are shown first — these block journeys your team may already expect to
            run.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article
                key={item.key}
                className={cn(
                  'rounded-lg border p-4 print:break-inside-avoid',
                  item.mapped
                    ? 'border-br-border bg-br-white'
                    : 'border-br-danger/30 bg-br-danger-soft'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-br-ink">{item.label}</h3>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                      item.mapped
                        ? 'bg-br-success-soft text-br-success'
                        : 'bg-br-white text-br-danger'
                    )}
                  >
                    {item.mapped ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {item.mapped ? 'Mapped' : 'Not mapped'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-br-muted">
                  {item.mapped ? (
                    <>
                      Maps to project event{' '}
                      <span className="font-medium text-br-ink">{item.mappedTo}</span>
                    </>
                  ) : (
                    item.impact
                  )}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 border-t border-br-border pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-br-muted">
              Standard customer attributes
            </h3>
            <p className="mt-1 text-sm text-br-muted">
              Unmapped attributes silently break personalisation — names, contact details, and
              profile fields never reach campaigns.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {STANDARD_CUSTOMER_ATTRIBUTES.map((attr) => {
                const mappedTo = customerProperties[attr.key] ?? null;
                const mapped = Boolean(mappedTo);
                return (
                  <li
                    key={attr.key}
                    className="flex items-center justify-between rounded-md border border-br-border bg-br-white px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{attr.label}</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-semibold',
                        mapped ? 'text-br-success' : 'text-br-danger'
                      )}
                    >
                      {mapped ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {mapped ? 'Mapped' : 'Unmapped'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
