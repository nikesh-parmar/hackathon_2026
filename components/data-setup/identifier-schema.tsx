import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SourceTooltip } from '@/components/provenance/source-tooltip';
import { transformState, type TransformState } from '@/lib/derive';
import type { CustomerIdField } from '@/lib/types/snapshot';
import { cn, humanizeIdentifier } from '@/lib/utils';

interface IdentifierSchemaProps {
  identifiers: CustomerIdField[];
}

function TransformBadge({ state }: { state: TransformState }) {
  const copy =
    state === 'on'
      ? { label: 'On', className: 'bg-br-success-soft text-br-success' }
      : state === 'off'
        ? { label: 'Off', className: 'bg-br-surface text-br-muted' }
        : {
            label: 'Not configured',
            className: 'bg-br-warning-soft text-br-warning ring-1 ring-br-warning/30'
          };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
        copy.className
      )}
    >
      <span className="sr-only">Transform state: </span>
      {copy.label}
    </span>
  );
}

export function IdentifierSchemaSection({ identifiers }: IdentifierSchemaProps) {
  return (
    <section aria-labelledby="identifiers-heading" className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 id="identifiers-heading" className="font-display text-xl font-semibold">
          Identifier schema
        </h2>
        <SourceTooltip explanation="Read from your project's customer identity configuration — the IDs used to stitch visits into one customer profile." />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">How customers are recognised</CardTitle>
          <p className="text-sm text-br-muted">
            Identifiers without lowercase and trim transforms are a common cause of duplicate
            customer profiles, because the same email arriving with different casing or trailing
            whitespace creates separate records.
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Customer identifiers with hard or soft type and transform settings
              </caption>
              <thead>
                <tr className="border-b border-br-border text-xs uppercase tracking-wide text-br-muted">
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Identifier
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Hard or soft
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Lowercase transform
                  </th>
                  <th scope="col" className="px-2 py-3 font-semibold">
                    Trim transform
                  </th>
                </tr>
              </thead>
              <tbody>
                {identifiers.map((id) => (
                  <tr key={id.name} className="border-b border-br-border/70">
                    <th scope="row" className="px-2 py-3 font-medium text-br-ink">
                      <span className="block">{humanizeIdentifier(id.name)}</span>
                      <span className="text-xs font-normal text-br-muted">{id.name}</span>
                    </th>
                    <td className="px-2 py-3 capitalize">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full',
                            id.type === 'hard' ? 'bg-br-ink' : 'bg-br-muted'
                          )}
                          aria-hidden="true"
                        />
                        {id.type}
                        <span className="sr-only">
                          {id.type === 'hard'
                            ? ' — permanent identity'
                            : ' — temporary identity such as a cookie'}
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <TransformBadge state={transformState(id.transform_lowercase)} />
                    </td>
                    <td className="px-2 py-3">
                      <TransformBadge state={transformState(id.transform_trim)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
