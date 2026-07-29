import type { StandardEventKey } from '@/lib/types/snapshot';

export interface StandardEventCopy {
  label: string;
  impact: string;
}

export const STANDARD_EVENT_COPY: Record<StandardEventKey, StandardEventCopy> = {
  purchase: {
    label: 'Purchase',
    impact:
      'Purchase-based journeys, revenue reporting, and post-purchase flows cannot run until this is mapped.'
  },
  returned_purchase: {
    label: 'Returned purchase',
    impact:
      'Return reporting and win-back after refunds stay incomplete until this is mapped.'
  },
  purchase_item: {
    label: 'Purchase item',
    impact:
      'Item-level revenue and product affinity models stay incomplete until this is mapped.'
  },
  add_to_cart: {
    label: 'Add to cart',
    impact:
      'Abandoned cart automations and cart-based recommendations cannot run until this is mapped.'
  },
  remove_from_cart: {
    label: 'Remove from cart',
    impact:
      'Cart abandonment scoring and “still interested?” messaging lose accuracy until this is mapped.'
  },
  view_item: {
    label: 'View item',
    impact:
      'Product browse journeys and recently-viewed recommendations cannot run until this is mapped.'
  },
  view_category: {
    label: 'View category',
    impact:
      'Category interest segments and merchandising triggers stay incomplete until this is mapped.'
  },
  return_item: {
    label: 'Return item',
    impact:
      'Item-level return insights and replacement offers cannot run until this is mapped.'
  },
  search: {
    label: 'Search',
    impact:
      'Search intent campaigns and zero-result recovery cannot run until this is mapped.'
  },
  add_to_wishlist: {
    label: 'Add to wishlist',
    impact:
      'Wishlist reminder campaigns and affinity segments cannot run until this is mapped.'
  },
  remove_from_wishlist: {
    label: 'Remove from wishlist',
    impact:
      'Wishlist churn signals stay invisible until this is mapped.'
  },
  checkout: {
    label: 'Checkout',
    impact:
      'Checkout funnel analysis and mid-checkout recovery cannot run until this is mapped.'
  }
};

export const STANDARD_CUSTOMER_ATTRIBUTES = [
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'first_name', label: 'First name' },
  { key: 'last_name', label: 'Last name' },
  { key: 'gender', label: 'Gender' },
  { key: 'birthday', label: 'Birthday' },
  { key: 'address', label: 'Address' }
] as const;
