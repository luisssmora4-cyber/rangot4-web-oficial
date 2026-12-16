const euroNumber = new Intl.NumberFormat("de-DE", {
  useGrouping: true,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formato europeo con agrupación también para miles. */
export function fmtEUR(value:number):string {
  return `${euroNumber.format(value)} €`;
}
