// What simple rules know about a receipt: which lines can have each thing, and which one they would choose.

import { bestMoney, date, money, receiptNumber, supplierName, taxId } from "./find.js";
import { FIELDS } from "./receipt.js";

const CUSTOMER = /cliente|se[ñn]or|titular|locatario|recib[ií] de|customer|bill to/i;
const HEADING = /^\W*(?:original|duplicado|triplicado|factura|tique|ticket|recibo|remito|presupuesto|liquidaci[oó]n|cod\b|invoice|receipt|hola|buenas|buen d[ií]a|hi\b)|^.$/i;
const NAMED = /^(?:raz[oó]n social|apellido y nombre|nombre|proveedor|emisor|vendedor|locador|supplier|seller|from)\b.*:/i;
const OTHER_DATE = /inicio|venc|vto|v[aá]lido|per[ií]odo|due/i;
const DATED = /fecha|emi|date|issued/i;
const TOTAL = /\btotal\b|\bimporte\b|a pagar|amount due/i;
const SIGNED = /\b(?:soy|habla|this is|abrazos?|saludos|regards|cheers)\b.*\p{Lu}/iu;
const THANKED = /\b[Tt]hanks, \p{Lu}/u;  // "Thanks, Nick" is a signature, and "Thanks for your purchase" is not

const KIND = {
  rent: /alquiler|expensas|\brent\b/i,
  utilities: /kwh|energ[ií]a|internet|\bmegas\b|\bagua\b|\bgas\b|electric/i,
  cleaning: /limpieza|lavandina|detergente|desinfectante|cleaning/i,
  repairs: /reparaci|arregl|mantenimiento|mano de obra|correa|repuesto|repair/i,
  equipment: /mancuerna|barra|discos|colchoneta|\brack\b|barbell|dumbbell|\bmats?\b/i,
  advertising: /volantes|flyers?|cartel|campa[ñn]a|instagram|publicidad|advertising/i,
};

const ours = line => !CUSTOMER.test(line);
const labelled = line => NAMED.test(line) && ours(line);
const hasPrice = line => money(line).some(one => one.sure > 1);
const signed = line => SIGNED.test(line) || THANKED.test(line);

/** For each thing, the lines that can have it. The AI chooses among these, so it cannot take a greeting for the supplier, or a line without money for the total. */
export function possibleLines(lines) {
  const where = fits => lines.flatMap((line, i) => (fits(line) ? [i + 1] : []));
  const possible = Object.fromEntries(Object.entries(FIELDS).map(([id, { read }]) => [id, where(line => read(line).value !== "")]));
  const sure = where(line => supplierName(line) && (labelled(line) || signed(line)));
  possible.supplier = sure.length ? sure : where(line => supplierName(line) && ours(line) && !HEADING.test(line) && !hasPrice(line));
  return possible;
}

/** Points without AI. The answer has the shape of the one of the AI: for each thing the number of its line, or 0 when the paper does not say it. */
export function pointWithRules(lines) {
  const first = (...tries) => tries.map(fits => lines.findIndex(fits) + 1).find(Boolean) ?? 0;
  const titled = line => supplierName(line).split(" ").every(word => word.length > 0 && (word.length < 4 || !/^\p{Ll}/u.test(word)));  // names have capital letters

  const amount = i => bestMoney(lines[i]) ?? (lines[i + 1] ? bestMoney(lines[i + 1]) : null);
  const totals = lines.map((line, i) => ({ i, value: TOTAL.test(line) && !/sub\s?-?total/i.test(line) ? amount(i)?.value ?? 0 : 0 }));
  const biggest = totals.reduce((best, next) => (next.value > best.value ? next : best), { i: -1, value: 0 });
  const withMoney = lines.flatMap((line, i) => (hasPrice(line) ? i + 1 : []));

  return {
    supplier: first(labelled, signed, line => titled(line) && !HEADING.test(line) && ours(line)),
    taxId: first(line => taxId(line) && ours(line)),
    number: first(line => receiptNumber(line) && /\p{L}|-/u.test(line)),  // a number alone can be anything
    date: first(line => date(line) && DATED.test(line) && !OTHER_DATE.test(line), line => date(line) && !OTHER_DATE.test(line)),
    total: biggest.i + 1 || (withMoney.length === 1 ? withMoney[0] : 0),
    category: Object.keys(KIND).find(kind => lines.some(line => KIND[kind].test(line))) ?? "other",
  };
}
