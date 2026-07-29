'use client';

import { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip
} from 'recharts';
import { Ban, CircleDashed, Eye, Radio } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  summarizeEvents,
  eventProblemKind,
  sortEventsBySeverity
} from '@/lib/derive';
import type { EventDefinition } from '@/lib/types/snapshot';
import { cn, humanizeEvent } from '@/lib/utils';

type FilterKey = 'all' | 'unused' | 'forbidden' | 'no_realtime';

interface EventInventoryProps {
  events: EventDefinition[];
}

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All events' },
  { key: 'unused', label: 'Unused only' },
  { key: 'forbidden', label: 'Forbidden only' },
  { key: 'no_realtime', label: 'Not in real-time analytics' }
];

export function EventInventorySection({ events }: EventInventoryProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const summary = useMemo(() => summarizeEvents(events), [events]);

  const chartData = [
    { name: 'Observed', value: summary.observed, color: 'var(--br-success)' },
    { name: 'Defined but never seen', value: summary.unused, color: 'var(--br-warning)' },
    { name: 'Tracking blocked', value: summary.blocked, color: 'var(--br-danger)' }
  ].filter((d) => d.value > 0);

  const rows = useMemo(() => {
    const sorted = sortEventsBySeverity(events);
    return sorted.filter((event) => {
      if (filter === 'unused') return !event.used && !event.forbidden;
      if (filter === 'forbidden') return event.forbidden;
      if (filter === 'no_realtime') return !event.real_time_analytics && !event.forbidden;
      return true;
    });
  }, [events, filter]);

  return (
    <section aria-labelledby="events-heading" className="space-y-4">
      <h2 id="events-heading" className="font-display text-xl font-semibold">
        Event inventory
      </h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What you track today</CardTitle>
          <p className="text-sm text-br-muted">
            Problems are listed first: blocked tracking, then events that are defined but never
            observed.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:items-center">
            <div className="h-48 w-full print:break-inside-avoid" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-br-success" aria-hidden="true" />
                <span>
                  <strong>{summary.observed}</strong> observed in the project
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CircleDashed className="h-4 w-4 text-br-warning" aria-hidden="true" />
                <span>
                  <strong>{summary.unused}</strong> defined but never seen
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Ban className="h-4 w-4 text-br-danger" aria-hidden="true" />
                <span>
                  <strong>{summary.blocked}</strong> tracking blocked
                </span>
              </li>
            </ul>
          </div>

          <div
            className="flex flex-wrap gap-2 print:hidden"
            role="group"
            aria-label="Filter event inventory"
          >
            {FILTERS.map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant={filter === item.key ? 'default' : 'secondary'}
                aria-pressed={filter === item.key}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
              <caption className="sr-only">Event types with source, observation, and status</caption>
              <thead>
                <tr className="border-b border-br-border text-xs uppercase tracking-wide text-br-muted">
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Event
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Source
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Observed
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Real-time analytics
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Properties
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Tracking status
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((event) => {
                  const kind = eventProblemKind(event);
                  return (
                    <tr key={event.type} className="border-b border-br-border/70 align-top">
                      <th scope="row" className="px-2 py-3 font-medium">
                        <span className="block">{humanizeEvent(event.type, event.name)}</span>
                        <span className="text-xs font-normal text-br-muted">{event.type}</span>
                      </th>
                      <td className="px-2 py-3">
                        {event.source === 'data' ? 'SDK-collected' : 'Manually defined'}
                      </td>
                      <td className="px-2 py-3">
                        {event.used ? (
                          <span className="inline-flex items-center gap-1 text-br-success">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-br-warning">
                            <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                            Never seen
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-3">
                        {event.real_time_analytics ? (
                          <span className="inline-flex items-center gap-1 text-br-success">
                            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                            On
                          </span>
                        ) : (
                          <span className="text-br-muted">Off</span>
                        )}
                      </td>
                      <td className="px-2 py-3 tabular-nums">{event.property_count}</td>
                      <td className="px-2 py-3">
                        <StatusPill kind={kind} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 ? (
              <p className="py-6 text-sm text-br-muted">No events match this filter.</p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function StatusPill({ kind }: { kind: ReturnType<typeof eventProblemKind> }) {
  if (kind === 'forbidden') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-br-danger-soft px-2 py-1 text-xs font-semibold text-br-danger">
        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
        Blocked
      </span>
    );
  }
  if (kind === 'unused') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-br-warning-soft px-2 py-1 text-xs font-semibold text-br-warning">
        <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
        Unused
      </span>
    );
  }
  if (kind === 'no_realtime') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-br-surface px-2 py-1 text-xs font-semibold text-br-muted">
        <Radio className="h-3.5 w-3.5" aria-hidden="true" />
        No real-time
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-br-success-soft px-2 py-1 text-xs font-semibold text-br-success'
      )}
    >
      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
      Healthy
    </span>
  );
}
