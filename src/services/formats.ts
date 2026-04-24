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