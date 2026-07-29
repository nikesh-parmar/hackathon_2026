import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Snapshot } from '@/lib/types/snapshot';
import { snapshotSchema } from '@/lib/data/snapshot-schema';

/**
 * Data-access layer for project snapshots.
 * Phase 1: reads the validated fixture.
 * Phase 2: swap the source to a stored Loomi Connect snapshot without UI changes.
 */
export async function getSnapshot(projectId?: string): Promise<Snapshot> {
  const fixturePath = path.join(
    process.cwd(),
    'lib/data/fixtures/snapshot.sample.json'
  );

  let raw: unknown;
  try {
    const text = await readFile(fixturePath, 'utf8');
    raw = JSON.parse(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to load snapshot fixture: ${message}`);
  }

  const parsed = snapshotSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .slice(0, 8)
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(
      `Snapshot fixture failed validation${projectId ? ` for project ${projectId}` : ''}: ${details}`
    );
  }

  const snapshot = parsed.data as Snapshot;

  if (projectId && snapshot.meta.project_id !== projectId) {
    // Fixture phase ignores project filtering but keeps the parameter for Phase 2.
    console.warn(
      `[getSnapshot] Requested project ${projectId}; fixture has ${snapshot.meta.project_id}`
    );
  }

  return snapshot;
}
