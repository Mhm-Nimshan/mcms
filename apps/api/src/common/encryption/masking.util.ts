/** Masking helpers for sensitive fields shown to roles without full access. */

export function maskNic(value: string): string {
  const visible = value.slice(-4);
  return `${"*".repeat(Math.max(value.length - 4, 3))}${visible}`;
}

export function maskPhone(value: string): string {
  const visible = value.slice(-3);
  return `${value.slice(0, 3)}${"*".repeat(Math.max(value.length - 6, 3))}${visible}`;
}

export function maskAmount(_value: number): string {
  return "•••••";
}

export function maskText(_value: string): string {
  return "[restricted]";
}
