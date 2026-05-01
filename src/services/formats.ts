export const formatBRL = (value: number): string => {
  const abs = Math.abs(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value >= 0 ? `R$ ${abs}` : `R$ (${abs})`;
};

export const formatDBToDate = (date: string): string => {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
};

export const formatDateToDB = (date: string): string => {
  if (!date || !/^\d{2}\/\d{2}\/\d{4}$/.test(date)) {
    return date;
  }
  const [day, month, year] = date.split("/");
  return `${year}-${month}-${day}`;
};

export const centsToBrl = (cents: number): string =>
    (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const brlInputToCents = (value: string): number =>
    Math.round(parseFloat(value.replace(",", ".")) * 100);

export const fmtPct = (v: number): string => `${v.toFixed(2)}%`;
export const fmtPctSigned = (v: number): string =>
    `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;