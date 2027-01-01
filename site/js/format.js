// How money and dates are shown. Money the way it is written in Argentina, which is where the receipts come from.

const PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const AMOUNT = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const SHORT_DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const pesos = value => PESOS.format(value);
export const amount = value => (value === "" ? "" : AMOUNT.format(value));
export const longDate = iso => DAY.format(new Date(iso));
export const shortDate = iso => SHORT_DAY.format(new Date(iso));
