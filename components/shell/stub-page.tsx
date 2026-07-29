import { AppShell } from '@/components/shell/app-shell';
import { getSnapshot } from '@/lib/data/get-snapshot';

export async function ShellFromSnapshot({
  children
}: {
  children: React.ReactNode;
}) {
  const snapshot = await getSnapshot();
  return (
    <AppShell
      projectName={snapshot.meta.project_name}
      collectedAt={snapshot.meta.collected_at}
    >
      {children}
    </AppShell>
  );
}

export function StubPage({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="rounded-xl border border-br-border bg-br-white p-8 print:break-inside-avoid">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-br-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-br-muted">
        {description}
      </p>
      <p className="mt-8 inline-flex rounded-md bg-br-surface px-3 py-1.5 text-sm font-semibold text-br-ink">
        Coming soon
      </p>
    </section>
  );
}
