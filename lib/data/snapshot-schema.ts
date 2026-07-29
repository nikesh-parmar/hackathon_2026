import { z } from 'zod';
import { STANDARD_EVENT_KEYS } from '@/lib/types/snapshot';

const identifierTypeSchema = z.enum(['hard', 'soft']);
const schemaSourceSchema = z.enum(['user', 'data']);

export const customerIdFieldSchema = z.object({
  name: z.string(),
  type: identifierTypeSchema,
  transform_lowercase: z.boolean().nullable(),
  transform_trim: z.boolean().nullable()
});

export const customerPropertyDefinitionSchema = z.object({
  property: z.string(),
  type: z.string(),
  description: z.string().nullable(),
  source: schemaSourceSchema,
  used: z.boolean(),
  private: z.boolean(),
  deleting: z.boolean(),
  example_values: z.string().nullable()
});

export const eventDefinitionSchema = z.object({
  type: z.string(),
  name: z.string().nullable(),
  description: z.string().nullable(),
  source: schemaSourceSchema,
  used: z.boolean(),
  private: z.boolean().nullable(),
  forbidden: z.boolean(),
  deleting: z.boolean(),
  real_time_analytics: z.boolean(),
  property_count: z.number().int().nonnegative()
});

const standardEventKeySchema = z.enum(
  STANDARD_EVENT_KEYS as [string, ...string[]]
);

export const snapshotSchema = z.object({
  meta: z.object({
    run_id: z.string(),
    project_id: z.string(),
    project_name: z.string(),
    collected_at: z.string(),
    region: z.string(),
    partial_failures: z.array(
      z.object({
        area: z.string(),
        reason: z.string()
      })
    )
  }),
  setup: z.object({
    identifiers: z.array(customerIdFieldSchema),
    events: z.array(eventDefinitionSchema),
    properties: z.array(customerPropertyDefinitionSchema),
    property_limit: z.object({
      max_customer_properties: z.number().int().positive(),
      are_all_used: z.boolean()
    }),
    catalog_count: z.number().int().nonnegative(),
    project_count: z.number().int().nonnegative()
  }),
  mapping: z.object({
    standard_events: z.record(standardEventKeySchema, z.string().nullable()),
    customer_properties: z.record(z.string(), z.string().nullable()),
    consents: z.record(z.string(), z.string().nullable())
  })
});

export type SnapshotParsed = z.infer<typeof snapshotSchema>;
