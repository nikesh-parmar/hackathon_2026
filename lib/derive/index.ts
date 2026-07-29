import type { Snapshot, StandardEventKey } from '@/lib/types/snapshot';
import { STANDARD_EVENT_KEYS } from '@/lib/types/snapshot';
import { STANDARD_EVENT_COPY } from '@/lib/constants/standard-events';

export interface HeaderStats {
  eventTypes: number;
  propertiesDefined: number;
  propertyCeiling: number;
  propertyUsageRatio: number;
  identifiersConfigured: number;
  catalogsConnected: number;
  projects: number;
  propertiesNearLimit: boolean;
}

export function deriveHeaderStats(snapshot: Snapshot): HeaderStats {
  const defined = snapshot.setup.properties.length;
  const ceiling = snapshot.setup.property_limit.max_customer_properties;
  const ratio = ceiling > 0 ? defined / ceiling : 0;
  return {
    eventTypes: snapshot.setup.events.length,
    propertiesDefined: defined,
    propertyCeiling: ceiling,
    propertyUsageRatio: ratio,
    identifiersConfigured: snapshot.setup.identifiers.length,
    catalogsConnected: snapshot.setup.catalog_count,
    projects: snapshot.setup.project_count,
    propertiesNearLimit: ratio >= 0.8
  };
}

export interface MappingCoverageItem {
  key: StandardEventKey;
  label: string;
  impact: string;
  mappedTo: string | null;
  mapped: boolean;
}

export function deriveStandardEventCoverage(snapshot: Snapshot): {
  mappedCount: number;
  total: number;
  items: MappingCoverageItem[];
} {
  const items = STANDARD_EVENT_KEYS.map((key) => {
    const mappedTo = snapshot.mapping.standard_events[key] ?? null;
    const copy = STANDARD_EVENT_COPY[key];
    return {
      key,
      label: copy.label,
      impact: copy.impact,
      mappedTo,
      mapped: Boolean(mappedTo)
    };
  }).sort((a, b) => Number(a.mapped) - Number(b.mapped));

  return {
    mappedCount: items.filter((i) => i.mapped).length,
    total: items.length,
    items
  };
}

export type TransformState = 'on' | 'off' | 'not_configured';

export function transformState(value: boolean | null): TransformState {
  if (value === null) return 'not_configured';
  return value ? 'on' : 'off';
}

export interface EventInventorySummary {
  observed: number;
  unused: number;
  blocked: number;
}

export function deriveEventInventorySummary(snapshot: Snapshot): EventInventorySummary {
  return summarizeEvents(snapshot.setup.events);
}

export function summarizeEvents(events: Snapshot['setup']['events']): EventInventorySummary {
  let observed = 0;
  let unused = 0;
  let blocked = 0;
  for (const event of events) {
    if (event.forbidden) {
      blocked += 1;
      continue;
    }
    if (!event.used) {
      unused += 1;
      continue;
    }
    observed += 1;
  }
  return { observed, unused, blocked };
}

export type EventProblemKind = 'forbidden' | 'unused' | 'no_realtime' | 'ok';

export function eventProblemKind(
  event: Snapshot['setup']['events'][number]
): EventProblemKind {
  if (event.forbidden) return 'forbidden';
  if (!event.used) return 'unused';
  if (!event.real_time_analytics) return 'no_realtime';
  return 'ok';
}

export function sortEventsBySeverity(
  events: Snapshot['setup']['events']
): Snapshot['setup']['events'] {
  const rank: Record<EventProblemKind, number> = {
    forbidden: 0,
    unused: 1,
    no_realtime: 2,
    ok: 3
  };
  return [...events].sort((a, b) => {
    const diff = rank[eventProblemKind(a)] - rank[eventProblemKind(b)];
    if (diff !== 0) return diff;
    const an = (a.name || a.type).toLowerCase();
    const bn = (b.name || b.type).toLowerCase();
    return an.localeCompare(bn);
  });
}

export function isAreaFailed(snapshot: Snapshot, area: string): string | null {
  const hit = snapshot.meta.partial_failures.find(
    (f) => f.area.toLowerCase() === area.toLowerCase()
  );
  return hit?.reason ?? null;
}
