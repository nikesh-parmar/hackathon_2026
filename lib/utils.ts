import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDataAsOf(iso: string, locale?: string) {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(locale || undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export function humanizeIdentifier(name: string) {
  const labels: Record<string, string> = {
    registered: 'Registered customer ID',
    email_id: 'Email ID',
    cookie: 'Browser cookie',
    shopify_id: 'Shopify customer ID'
  };
  return labels[name] || name.replace(/_/g, ' ');
}

export function humanizeEvent(type: string, name?: string | null) {
  if (name && name.trim()) return name;
  return type
    .split(/[_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
