

export const centsToBrl = (cents: number): string =>
    (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const brlInputToCents = (value: string): number =>
    Math.round(parseFloat(value.replace(",", ".")) * 100);

export const fmtPct = (v: number): string => `${v.toFixed(2)}%`;
export const fmtPctSigned = (v: number): string =>
    `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
