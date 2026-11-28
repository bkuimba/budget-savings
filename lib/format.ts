const currency = process.env.NEXT_PUBLIC_CURRENCY || "USD";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency });

export function formatMoney(value: number) {
  return money.format(value);
}

export function formatDate(iso: string) {
  // occurred_on is a plain date (YYYY-MM-DD); format without timezone shifts.
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
