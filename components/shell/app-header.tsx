import Link from 'next/link';
import { formatDataAsOf } from '@/lib/utils';

interface AppHeaderProps {
  projectName: string;
  collectedAt: string;
}

export function AppHeader({ projectName, collectedAt }: AppHeaderProps) {
  return (
    <header className="border-b border-br-ink/10 bg-br-yellow print:border-b print:bg-br-yellow">
      <div className="mx-auto flex w-full max-w-content flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-br-ink/70">
            Bloomreach
          </p>
          <Link
            href="/performance/data-setup"
            className="mt-1 block font-display text-2xl font-semibold tracking-tight text-br-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-br-ink"
          >
            Your Client Services Agent
          </Link>
          <p className="mt-1 text-sm font-medium text-br-ink/80">{projectName}</p>
        </div>
        <DataAsOf collectedAt={collectedAt} />
      </div>
    </header>
  );
}

export function DataAsOf({ collectedAt }: { collectedAt: string }) {
  return (
    <p
      className="inline-flex items-center rounded-md bg-br-ink px-3 py-1.5 text-sm font-semibold text-br-yellow"
      aria-label={`Data as of ${formatDataAsOf(collectedAt)}`}
    >
      Data as of {formatDataAsOf(collectedAt)}
    </p>
  );
}
