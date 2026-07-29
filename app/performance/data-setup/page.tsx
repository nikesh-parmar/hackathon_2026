import { HeaderStatsSection } from '@/components/data-setup/header-stats';
import { StandardMappingSection } from '@/components/data-setup/standard-mapping';
import { IdentifierSchemaSection } from '@/components/data-setup/identifier-schema';
import { EventInventorySection } from '@/components/data-setup/event-inventory';
import { ShellFromSnapshot } from '@/components/shell/stub-page';
import { getSnapshot } from '@/lib/data/get-snapshot';
import {
  deriveHeaderStats,
  deriveStandardEventCoverage,
  isAreaFailed
} from '@/lib/derive';

export default async function DataSetupPage() {
  const snapshot = await getSnapshot();
  const stats = deriveHeaderStats(snapshot);
  const coverage = deriveStandardEventCoverage(snapshot);
  const mappingFailure = isAreaFailed(snapshot, 'mapping');

  return (
    <ShellFromSnapshot>
      <div className="space-y-10">
        <HeaderStatsSection stats={stats} />

        {mappingFailure ? (
          <UnavailableNotice
            title="Standard schema mapping unavailable"
            reason={mappingFailure}
          />
        ) : (
          <StandardMappingSection
            mappedCount={coverage.mappedCount}
            total={coverage.total}
            items={coverage.items}
            customerProperties={snapshot.mapping.customer_properties}
          />
        )}

        <IdentifierSchemaSection identifiers={snapshot.setup.identifiers} />

        <EventInventorySection events={snapshot.setup.events} />

        {snapshot.meta.partial_failures.length > 0 ? (
          <aside className="rounded-xl border border-br-warning/30 bg-br-warning-soft p-4 text-sm text-br-warning print:break-inside-avoid">
            <p className="font-semibold">Partial collection notice</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {snapshot.meta.partial_failures.map((failure) => (
                <li key={`${failure.area}-${failure.reason}`}>
                  <span className="font-medium capitalize">{failure.area}</span>: {failure.reason}
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </ShellFromSnapshot>
  );
}

function UnavailableNotice({ title, reason }: { title: string; reason: string }) {
  return (
    <section className="rounded-xl border border-br-warning/40 bg-br-warning-soft p-6 print:break-inside-avoid">
      <h2 className="font-display text-xl font-semibold text-br-ink">{title}</h2>
      <p className="mt-2 text-sm text-br-muted">{reason}</p>
      <p className="mt-4 text-sm font-semibold text-br-warning">Unavailable — not zero</p>
    </section>
  );
}
