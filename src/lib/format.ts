import type { LedgerEntry } from '../types/skillswap';

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDayHeader(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function computeRefundPreview(startsAtIso: string, credits: number, nowMs: number = Date.now()) {
  const startsMs = new Date(startsAtIso).getTime();
  const diffMs = startsMs - nowMs;
  const twoHoursMs = 2 * 60 * 60 * 1000;
  const isFullRefund = diffMs >= twoHoursMs;
  const refundAmount = isFullRefund ? credits : Math.floor(credits * 0.5);
  return {
    isFullRefund,
    refundAmount,
  };
}

export function exportLedgerCsv(memberName: string, entries: LedgerEntry[]): void {
  const escapeCsv = (value: string | number) => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = ['Date', 'Type', 'Credits', 'Booking ID', 'Description'];
  const rows = entries.map((entry) => [
    new Date(entry.created_at).toISOString(),
    entry.type,
    entry.amount,
    entry.booking?.booking_code ?? '',
    entry.description,
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = memberName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `skillswap-ledger-${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
