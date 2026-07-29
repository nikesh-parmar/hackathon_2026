export type IdentifierType = 'hard' | 'soft';
export type SchemaSource = 'user' | 'data';

export interface CustomerIdField {
  name: string;
  type: IdentifierType;
  transform_lowercase: boolean | null;
  transform_trim: boolean | null;
}

export interface CustomerPropertyDefinition {
  property: string;
  type: string;
  description: string | null;
  source: SchemaSource;
  used: boolean;
  private: boolean;
  deleting: boolean;
  example_values: string | null;
}

export interface EventDefinition {
  type: string;
  name: string | null;
  description: string | null;
  source: SchemaSource;
  used: boolean;
  private: boolean | null;
  forbidden: boolean;
  deleting: boolean;
  real_time_analytics: boolean;
  property_count: number;
}

/** The twelve standard e-commerce events, mapped to a project event type or null. */
export type StandardEventKey =
  | 'purchase'
  | 'returned_purchase'
  | 'purchase_item'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_item'
  | 'view_category'
  | 'return_item'
  | 'search'
  | 'add_to_wishlist'
  | 'remove_from_wishlist'
  | 'checkout';

export const STANDARD_EVENT_KEYS: StandardEventKey[] = [
  'purchase',
  'returned_purchase',
  'purchase_item',
  'add_to_cart',
  'remove_from_cart',
  'view_item',
  'view_category',
  'return_item',
  'search',
  'add_to_wishlist',
  'remove_from_wishlist',
  'checkout'
];

export interface Snapshot {
  meta: {
    run_id: string;
    project_id: string;
    project_name: string;
    collected_at: string;
    region: string;
    partial_failures: Array<{ area: string; reason: string }>;
  };
  setup: {
    identifiers: CustomerIdField[];
    events: EventDefinition[];
    properties: CustomerPropertyDefinition[];
    property_limit: { max_customer_properties: number; are_all_used: boolean };
    catalog_count: number;
    project_count: number;
  };
  mapping: {
    standard_events: Record<StandardEventKey, string | null>;
    customer_properties: Record<string, string | null>;
    consents: Record<string, string | null>;
  };
}
