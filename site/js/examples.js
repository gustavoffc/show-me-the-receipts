// Three receipts to try the page. Everybody here is invented. The dates move with today, so they never get old.

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function examples(today = new Date()) {
  const day = ago => new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
  const short = ago => day(ago).toLocaleDateString("es-AR");
  const words = ago => `${day(ago).getDate()} de ${MONTHS[day(ago).getMonth()]}`;

  return {
    "An invoice": `FACTURA B
LIMPIEZA EL CARPINCHO SRL
CUIT 30-12345678-1
N° 0003-00001234
Fecha: ${short(3)}
Cliente: Gimnasio El Salto SRL
Lavandina 5 L x 10 $ 30.000,00
Desinfectante x 5 $ 15.000,00
Subtotal $ 45.000,00
IVA 21% $ 9.450,00
TOTAL $ 54.450,00`,
    "A message": `Hola! El arreglo de la cinta salía 180 mil
pero te lo dejo en 150 mil si es en efectivo
Pasé el ${words(2)} a la mañana
Cambié la correa y el rodillo de atrás
Saludos, Nico Cintas y Motores`,
    "One with problems": `FUMIGACIONES LA VIZCACHA
CUIT 30-71123456-8
Recibo N° 000412
Fecha: ${short(-2)}
Control de plagas, dos salas
TOTAL US$ 120,00`,
  };
}
