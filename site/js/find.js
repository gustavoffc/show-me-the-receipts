// Reads money, dates, tax IDs and receipt numbers inside one line of text.
// The AI only says which line to look at. What that line says is always read here, by code.
// The little marks like (?<!\d) in the patterns are also for speed: without them, a very long line of digits or of # froze the page.

const MONTHS = [
  "enero|ene|january|jan", "febrero|feb|february", "marzo|mar|march", "abril|abr|april|apr", "mayo|may", "junio|jun|june",
  "julio|jul|july", "agosto|ago|august|aug", "septiembre|setiembre|sep|set|sept|september", "octubre|oct|october", "noviembre|nov|november", "diciembre|dic|december|dec",
];
const MONTH = MONTHS.join("|");

const TAX_ID = /(?<!\d)(\d{2})[-. ]?(\d{8})[-. ]?(\d)(?!\d)/;
const YEAR_FIRST = /(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/;
const DAY_FIRST = /(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/;
const DAY_MONTH = new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de\\s+)?(${MONTH})\\b\\.?(?:,?\\s+(?:del?\\s+)?(\\d{4}))?`, "i");
const MONTH_DAY = new RegExp(`\\b(${MONTH})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "i");
// "December 9", without the year. Only English names: in Spanish, "set 3" can be a set of three, and "mar 3" a Tuesday
const ENGLISH_DAY = /\b(january|jan|february|feb|march|april|apr|may|june|jun|july|jul|august|aug|september|sept|october|oct|november|nov|december|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?![.,]\d)/i;
const TIME = /(?<!\d)\d{1,2}:\d{2}(?::\d{2})?(?!\d)/;

const OFFICIAL_NUMBER = /(?<!\d)(\d{4,5})\s*-\s*(\d{8})(?!\d)/;
const SPLIT_NUMBER = /punto de venta:?\s*(\d{4,5}).{0,30}?n(?:ro|[uú]mero|[°º])\.?:?\s*(\d{1,8})/i;
const SIMPLE_NUMBER = /(?:\bn[°º]|\bnro\b|\bn[uú]mero\b|\bno\.|(?<!#\s?)#|\bfactura\b|\bticket\b|\brecibo\b|\bremito\b|\binvoice\b|\breceipt\b)[\s.:°º#]*(?:(?:n[°º]|nro|no\b|number)[\s.:#]*)?((?:[a-z]{1,4}-)?\d[\d-]{1,14})(?![\d.,]*\d)/i;

// Everything that has digits and is not money. It is taken out before looking for amounts.
const NOT_MONEY = [
  TAX_ID, YEAR_FIRST, DAY_FIRST, MONTH_DAY, DAY_MONTH, ENGLISH_DAY, OFFICIAL_NUMBER, TIME,
  /\b(?:tel|cel|whatsapp|wsp|phone)[a-zé]*\.?:?\s*[\d\s()+-]{6,}/i,
  /(?<!\d)\d+(?:[.,]\d+)?\s*%/,
  /\d{9,}/,
].map(pattern => new RegExp(pattern.source, pattern.flags + "g"));

const AMOUNT = /(?<![\d.,])(?:(u\$s|us\$|u\$d|usd|ars|\$)\s*)?(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?![\d])(?:[.,]-)?(?:\s*(millones|mill[oó]n|million|mil|thousand|lucas?|palos?|k)\b(?:\s+(\d{3})\b)?)?(\s*(?:d[oó]lares|usd)\b)?/gi;
const TIMES = { mil: 1e3, thousand: 1e3, luca: 1e3, lucas: 1e3, k: 1e3, palo: 1e6, palos: 1e6, millon: 1e6, "millón": 1e6, million: 1e6, millones: 1e6 };

/** "45.000,00" and "45,000.00" are the same amount. The last separator is for cents only when one or two digits follow it. */
function toNumber(text) {
  const cents = /[.,](\d{1,2})$/.exec(text);
  const whole = (cents ? text.slice(0, cents.index) : text).replace(/[.,]/g, "");
  return Number(whole + (cents ? "." + cents[1] : ""));
}

/** Every amount of a line: { value, currency, sure }. It is surer with a money sign than with dots, and with dots than alone. */
export function money(line) {
  const clean = NOT_MONEY.reduce((text, pattern) => text.replace(pattern, found => " ".repeat(found.length)), line);
  return [...clean.matchAll(AMOUNT)].map(([, sign, number, times, rest, dollars]) => ({
    value: toNumber(number) * (times ? TIMES[times.toLowerCase()] : 1) + Number(rest ?? 0),
    currency: dollars || /^u/i.test(sign ?? "") ? "USD" : "ARS",
    sure: sign || times || dollars ? 3 : /[.,]/.test(number) ? 2 : 1,
  }));
}

/** The amount that matters in a line. Receipts write it at the end, after the quantity and the unit price. */
export function bestMoney(line) {
  return money(line).reduce((best, next) => (!best || next.sure >= best.sure ? next : best), null);
}

export function taxId(line) {
  const found = TAX_ID.exec(line);
  return found ? found.slice(1, 4).join("-") : "";
}

/** The digit that closes an Argentine tax ID, worked out from the other ten. Some numbers have none: nobody can have them. */
export function checkDigit(id) {
  const digits = id.replace(/\D/g, "").slice(0, 10);
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((total, weight, i) => total + weight * digits[i], 0);
  const digit = (11 - (sum % 11)) % 11;
  return digit === 10 ? null : digit;
}

function realDate(year, month, day) {
  const made = new Date(Date.UTC(year, month - 1, day));
  const same = made.getUTCMonth() === month - 1 && made.getUTCDate() === day;
  return same ? made.toISOString().slice(0, 10) : null;
}

/** The first date of a line: { iso, yearMissing }, or null. */
export function date(line, today = new Date()) {
  const monthOf = name => MONTHS.findIndex(names => names.split("|").includes(name.toLowerCase())) + 1;
  const answer = (year, month, day) => { const iso = realDate(year, month, day); return iso && { iso, yearMissing: false }; };
  let found;

  if ((found = YEAR_FIRST.exec(line))) return answer(+found[1], +found[2], +found[3]);
  if ((found = DAY_FIRST.exec(line))) {
    const [a, b] = [+found[1], +found[2]], year = +found[3] < 100 ? 2000 + +found[3] : +found[3];
    return b > 12 ? answer(year, a, b) : answer(year, b, a);  // 12/25/2026 can only be a date with the month first
  }
  if ((found = MONTH_DAY.exec(line))) return answer(+found[3], monthOf(found[1]), +found[2]);

  let day, month;
  if ((found = DAY_MONTH.exec(line))) {
    [day, month] = [+found[1], monthOf(found[2])];
    if (found[3]) return answer(+found[3], month, day);
  } else if ((found = ENGLISH_DAY.exec(line))) [day, month] = [+found[2], monthOf(found[1])];
  else return null;

  const passed = new Date(today.getFullYear(), month - 1, day) <= today;
  const iso = realDate(today.getFullYear() - (passed ? 0 : 1), month, day);
  return iso && { iso, yearMissing: true };
}

export function receiptNumber(line) {
  if (/\bCAE\b/i.test(line) || TAX_ID.test(line)) return "";  // other long numbers that a receipt has
  const two = OFFICIAL_NUMBER.exec(line) ?? SPLIT_NUMBER.exec(line);
  if (two) return `${two[1]}-${two[2].padStart(8, "0")}`;
  return (SIMPLE_NUMBER.exec(line) ?? /^\W*(\d[\d-]{2,14})\W*$/.exec(line))?.[1] ?? "";
}

// How people introduce themselves or say goodbye in a message: "Soy Ana de Brillo Total", "Saludos, Nico", "Thanks, Nick"
const SIGNED = /^.*?\b(?:soy|habla|this is|abrazos?|saludos|besos|regards|cheers|thanks)\b[.,!]*\s+(?:\p{Lu}\p{L}+ (?:de|from) (?=\p{Lu}))?/iu;

/** The name in a line, without the label before it and without the numbers around it. */
export function supplierName(line) {
  const name = line
    .replace(/^[^:\d]{2,40}:\s*(?=\p{L})/u, "")  // "Razón social: Name"
    .replace(SIGNED, "")
    .replace(/\b(?:c\.?u\.?i\.?[tl]|fecha|domicilio)\b.*$/i, " ")
    .replace(TAX_ID, " ").replace(DAY_FIRST, " ").replace(TIME, " ")
    .replace(/\s+/g, " ").replace(/^[\s:,.\-–]+|[\s:,\-–]+$/g, "").replace(/(?<=\p{Ll}{2})\.$/u, "");
  return /\p{L}{2}/u.test(name.replace(AMOUNT, "")) ? name : "";
}
