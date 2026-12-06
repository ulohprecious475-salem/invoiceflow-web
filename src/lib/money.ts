export function formatNaira(kobo: string | number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(Number(kobo) / 100);
}

export function nairaToKobo(input: string): string | null {
  const m = input.trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;

  const kobo = BigInt(m[1]) * 100n + BigInt((m[2] ?? '').padEnd(2, '0'));
  return kobo > 0n ? kobo.toString() : null;
}