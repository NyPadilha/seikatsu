

export const centsToBrl = (cents: number): string =>
    (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const brlInputToCents = (value: string): number =>
    Math.round(parseFloat(value.replace(",", ".")) * 100);

export const fmtPct = (v: number): string => `${v.toFixed(2)}%`;
export const fmtPctSigned = (v: number): string =>
    `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;

/** compact axis label: 350000 cents -> "R$4k", 35000 -> "R$350" */
export const brlShort = (cents: number): string =>
    Math.abs(cents) >= 100000
        ? `R$${(cents / 100000).toFixed(0)}k`
        : `R$${(cents / 100).toFixed(0)}`;
