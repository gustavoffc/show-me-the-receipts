// Receipts with their right answers, to measure how well each reader points.
// Everybody here is invented. The tax IDs close with the right digit, but are outside the ranges in use.
// An empty answer means "the paper does not say it". Where two answers are fair, both are listed.

// The day they were written. "El 9 de diciembre" has no year, so the right answer depends on the day somebody reads it
export const WRITTEN = new Date("2026-12-31T12:00");

/** Used while writing the rules and the prompt, so a good mark here proves little. */
export const PRACTICE = [
  {
    kind: "invoice",
    text: `ORIGINAL
B
COD. 006
FACTURA
LIMPIEZA EL CARPINCHO SRL
Razón Social: LIMPIEZA EL CARPINCHO SRL
Domicilio Comercial: AV. LOS LAPACHOS 1200 - RESISTENCIA, CHACO
Condición frente al IVA: IVA Responsable Inscripto
Punto de Venta: 00003 Comp. Nro: 00001234
Fecha de Emisión: 12/12/2026
CUIT: 30123456781
Ingresos Brutos: 30-12345678-1
Fecha de Inicio de Actividades: 01/03/2015
Período Facturado Desde: 01/12/2026 Hasta: 31/12/2026 Fecha de Vto. para el pago: 22/12/2026
CUIT: 30144444449 Apellido y Nombre / Razón Social: GIMNASIO EL SALTO SRL
Condición de venta: Contado
Código Producto / Servicio Cantidad U. Medida Precio Unit. % Bonif Imp. Bonif. Subtotal
Lavandina 5 L 10,00 unidades 3000,00 0,00 0,00 30000,00
Desinfectante de pisos 5,00 unidades 3000,00 0,00 0,00 15000,00
Subtotal: $ 45000,00
Importe Otros Tributos: $ 0,00
Importe Total: $ 45000,00
CAE N°: 75123456789012
Fecha de Vto. de CAE: 22/12/2026`,
    answer: { supplier: "LIMPIEZA EL CARPINCHO SRL", taxId: "30-12345678-1", number: "00003-00001234", date: "2026-12-12", total: 45000, category: "cleaning" },
  },
  {
    kind: "invoice",
    text: `FIT SERVICE DEL NORTE S.A.
Mantenimiento de cintas y bicicletas
CUIT 30-15555555-2
FACTURA A N° 0002-00004567
Fecha: 03/12/2026
Señor(es): Gimnasio El Salto SRL
CUIT: 30-14444444-9
Cambio de banda, cinta 3 $ 180.000,00
Mano de obra $ 60.000,00
Neto gravado $ 240.000,00
IVA 21% $ 50.400,00
TOTAL $ 290.400,00`,
    answer: { supplier: "FIT SERVICE DEL NORTE S.A.", taxId: "30-15555555-2", number: "0002-00004567", date: "2026-12-03", total: 290400, category: "repairs" },
  },
  {
    kind: "invoice",
    text: `C
COD. 011
FACTURA
Punto de Venta:
00001
Comp. Nro:
00000087
Fecha de Emisión:
28/11/2026
Apellido y Nombre: OJEDA MARISOL
CUIT: 27-81234567-8
Responsable Monotributo
Diseño de flyers y cartelería para la promo de verano
Importe Total:
$ 95000,00`,
    answer: { supplier: "OJEDA MARISOL", taxId: "27-81234567-8", number: ["00001-00000087", "00000087"], date: "2026-11-28", total: 95000, category: "advertising" },
  },
  {
    kind: "invoice",
    text: `Ironhill Fitness Supply
Invoice #INV-1042
Issued: November 18, 2026
Bill to: Gimnasio El Salto SRL
Olympic barbell 20 kg, 2 units $600.00
Bumper plates 10 kg, 8 units $950.00
Shipping $45.50
Total due: US$ 1,595.50
Payment within 30 days`,
    answer: { supplier: "Ironhill Fitness Supply", taxId: "", number: "INV-1042", date: "2026-11-18", total: 1595.5, category: "equipment" },
  },
  {
    kind: "invoice",
    text: `Cliente: GIMNASIO EL SALTO SRL
CUIT cliente: 30-14444444-9
Vendedor: PINTURERIA TRES BOCAS
CUIT: 20-80000001-8
Factura B 0005-00000310
Resistencia, 9 de diciembre de 2026
Látex interior 20 L $ 88.000,00
Rodillos x 3 $ 12.000,00
Seña entregada $ 50.000,00
Total factura $ 100.000,00
Resta pagar $ 50.000,00`,
    answer: { supplier: "PINTURERIA TRES BOCAS", taxId: "20-80000001-8", number: "0005-00000310", date: "2026-12-09", total: 100000, category: ["repairs", "other"] },
  },
  {
    kind: "ticket",
    text: `SUPER LA COSTA
CUIT 30-16666666-6
AV. SIEMPREVIVA 742
Ticket 0012-00098231
15/12/2026 19:42
DETERGENTE 750ML x 4 $ 9.200
TRAPO DE PISO x 6 $ 7.800
SUBTOTAL $ 17.000
TOTAL AHORRO $ 1.500
TOTAL $ 15.500
EFECTIVO $ 20.000
SU VUELTO $ 4.500
GRACIAS POR SU COMPRA`,
    answer: { supplier: "SUPER LA COSTA", taxId: "30-16666666-6", number: "0012-00098231", date: "2026-12-15", total: 15500, category: "cleaning" },
  },
  {
    kind: "ticket",
    text: `FERRETERIA EL TORNILLO FLOJO
de Ramón Insaurralde
20-80000002-6
5/12/26
10 tornillos 1/4 2.500
1 llave allen 6.300
cinta aisladora 1.900
TOTAL 10.700
No válido como factura`,
    answer: { supplier: ["FERRETERIA EL TORNILLO FLOJO", "Ramón Insaurralde"], taxId: "20-80000002-6", number: "", date: "2026-12-05", total: 10700, category: ["repairs", "other"] },
  },
  {
    kind: "ticket",
    text: `*** DUPLICADO ***
Librería y Gráfica Pindó
Recibo Nro. 158
Fecha 20/11/2026
Recibí de Gimnasio El Salto
la suma de $ 34.000
en concepto de 500 volantes color
Firma: L. Pindó`,
    answer: { supplier: ["Librería y Gráfica Pindó", "L. Pindó"], taxId: "", number: "158", date: "2026-11-20", total: 34000, category: "advertising" },
  },
  {
    kind: "ticket",
    text: `TIENDA DEPORTIVA EL AGUARÁ
CUIT: 30-17777770-2
TIQUE FACTURA B 0001-00022817
FECHA 10/12/2026 HORA 11:05
MANCUERNA HEX 10KG (2) $ 76.000,00
COLCHONETA 1M (5) $ 65.000,00
DESCUENTO 10% $ -14.100,00
TOTAL $ 126.900,00
TARJETA 3 CUOTAS DE $ 42.300,00`,
    answer: { supplier: "TIENDA DEPORTIVA EL AGUARÁ", taxId: "30-17777770-2", number: "0001-00022817", date: "2026-12-10", total: 126900, category: "equipment" },
  },
  {
    kind: "message",
    text: "[10:31, 12/12/2026] Raúl Service: Hola! Te paso lo de la cinta: cambié la correa y el motor, serían 85 lucas en total. Cualquier cosa avisame",
    answer: { supplier: ["Raúl Service", "Raúl"], taxId: "", number: "", date: "2026-12-12", total: 85000, category: "repairs" },
  },
  {
    kind: "message",
    text: "Buenas! Soy Mónica de Brillo Total. La limpieza de noviembre quedó en 120 mil, ya con los productos. El alias es brillo.total.mp",
    answer: { supplier: ["Brillo Total", "Mónica de Brillo Total", "Mónica"], taxId: "", number: "", date: "", total: 120000, category: "cleaning" },
  },
  {
    kind: "message",
    text: `Gus, te detallo:
la correa 20 mil
el motor 60 mil
la mano de obra te la dejo en 15
Con todo queda en 95 mil
Abrazo, Beto de Cintas Litoral`,
    answer: { supplier: ["Cintas Litoral", "Beto de Cintas Litoral", "Beto"], taxId: "", number: "", date: "", total: 95000, category: "repairs" },
  },
  {
    kind: "message",
    text: `Hola! El arreglo del aire salía 150 mil
pero te lo dejo en 130 mil si es en efectivo
pasé el 9 de diciembre a la mañana
Saludos, Nico Refrigeración`,
    answer: { supplier: ["Nico Refrigeración", "Nico"], taxId: "", number: "", date: "2026-12-09", total: 130000, category: "repairs" },
  },
  {
    kind: "message",
    text: `12/12/2026, 09:15 - Inmobiliaria Yrigoyen: Buen día! Le recuerdo el alquiler del local de diciembre
12/12/2026, 09:16 - Inmobiliaria Yrigoyen: El importe actualizado es de $ 680.000
12/12/2026, 09:16 - Inmobiliaria Yrigoyen: El mes pasado fueron $ 620.000`,
    answer: { supplier: "Inmobiliaria Yrigoyen", taxId: "", number: "", date: "2026-12-12", total: 680000, category: "rent" },
  },
  {
    kind: "message",
    text: "Hola, soy Tati la de las redes. Ya está programada la campaña de Instagram, después te paso cuánto salió todo. Besos!",
    answer: { supplier: ["Tati", "Tati la de las redes"], taxId: "", number: "", date: "", total: "", category: "advertising" },
  },
  {
    kind: "message",
    text: `Hi! This is Dana from Northwind Mats
The 12 rubber mats are $ 30.000 each
so it comes to $ 360.000 with delivery included
They will arrive on 21/12/2026
Thanks!`,
    answer: { supplier: ["Northwind Mats", "Dana from Northwind Mats", "Dana"], taxId: "", number: "", date: ["2026-12-21", ""], total: 360000, category: "equipment" },
  },
  {
    kind: "message",
    text: `PRESUPUESTO
Herrería Los Hermanos
Rack de sentadillas a medida: $ 410.000
Pintura al horno: $ 55.000
Son $ 465.000, seña del 50%
Válido por 10 días, 2/12/2026`,
    answer: { supplier: "Herrería Los Hermanos", taxId: "", number: "", date: "2026-12-02", total: 465000, category: "equipment" },
  },
  {
    kind: "bill",
    text: `COOPERATIVA ELECTRICA RIO PARDO LTDA
CUIT 30-18888888-3
LIQUIDACION DE SERVICIO PUBLICO N° 0009-01234567
Titular: GIMNASIO EL SALTO SRL
Período 11/2026
Emisión 01/12/2026
Saldo anterior $ 210.300,00
Su pago, gracias $ -210.300,00
Cargo fijo $ 18.450,00
Energía 1840 kWh $ 198.720,00
Impuestos $ 45.606,00
TOTAL A PAGAR $ 262.776,00
1er vencimiento 15/12/2026
2do vencimiento 29/12/2026 $ 270.659,28`,
    answer: { supplier: "COOPERATIVA ELECTRICA RIO PARDO LTDA", taxId: "30-18888888-3", number: "0009-01234567", date: "2026-12-01", total: 262776, category: "utilities" },
  },
  {
    kind: "bill",
    text: `Fibra Guaraní
Tu factura de diciembre
Cliente 4471902
Internet 600 megas
Precio de lista $ 52.000
Bonificación $ 12.000
Pagás $ 40.000
Vence el 18/12/2026
Factura B 0021-00771820
Fecha de emisión 05/12/2026`,
    answer: { supplier: "Fibra Guaraní", taxId: "", number: "0021-00771820", date: "2026-12-05", total: 40000, category: "utilities" },
  },
  {
    kind: "bill",
    text: `RECIBO DE ALQUILER
N° 000245
Locador: Delfina Romero
CUIL 27-82345678-1
Locatario: Gimnasio El Salto SRL
Local comercial, Calle Ceibo 455
Mes: diciembre de 2026
Alquiler $ 600.000,00
Expensas $ 75.000,00
Total recibido $ 675.000,00
Resistencia, 4 de diciembre de 2026`,
    answer: { supplier: "Delfina Romero", taxId: "27-82345678-1", number: "000245", date: "2026-12-04", total: 675000, category: "rent" },
  },
];

/** Written after the rules, and never used to improve anything. This is the mark that counts. */
export const EXAM = [
  {
    kind: "message",
    text: "Buen dia! soy Hugo el plomero. Ya quedó arreglada la pérdida del baño de damas. 45 mil la visita y 18 mil de materiales, o sea 63 mil. Cuando puedas me transferís",
    answer: { supplier: ["Hugo el plomero", "Hugo"], taxId: "", number: "", date: "", total: 63000, category: "repairs" },
  },
  {
    kind: "message",
    text: `72.500 salió el flete de las bicis
lo hice ayer a la tarde
Fletes Coronel`,
    answer: { supplier: "Fletes Coronel", taxId: "", number: "", date: "", total: 72500, category: ["other", "equipment"] },
  },
  {
    kind: "message",
    text: `[18:05, 7/12/2026] Lucía Toallas: hola! retiré 40 toallas
[18:05, 7/12/2026] Lucía Toallas: el lavado son 54 mil
[18:07, 7/12/2026] Lucía Toallas: perdón, 58 mil, me olvidé de las alfombras`,
    answer: { supplier: ["Lucía Toallas", "Lucía"], taxId: "", number: "", date: "2026-12-07", total: 58000, category: "cleaning" },
  },
  {
    kind: "message",
    text: `Che, lo del parlante ya está instalado
Te hice precio: 310
de lista está 340 mil
Sonido Taragüí`,
    answer: { supplier: "Sonido Taragüí", taxId: "", number: "", date: "", total: 310000, category: ["equipment", "other"] },
  },
  {
    kind: "message",
    text: `Hola, le escribe Elsa, la dueña del salón.
Este mes son 700.000 y 80.000 de gastos comunes
En total 780.000, vence el 10
Muchas gracias`,
    answer: { supplier: ["Elsa", "Elsa, la dueña del salón", "Elsa la dueña del salón"], taxId: "", number: "", date: "", total: 780000, category: "rent" },
  },
  {
    kind: "message",
    text: "Listo el mural de la entrada! Como habíamos quedado, la mitad ya me la diste (90 mil), faltan otros 90 mil. El trabajo completo es 180 mil. Abrazo, Jere Aerosol",
    answer: { supplier: ["Jere Aerosol", "Jere"], taxId: "", number: "", date: "", total: 180000, category: ["advertising", "other"] },
  },
  {
    kind: "message",
    text: `Good morning, here is the summary of the yoga blocks
24 blocks at $ 4.500
shipping is on us
you owe us $ 108.000
Best, Palo Santo Yoga Store`,
    answer: { supplier: "Palo Santo Yoga Store", taxId: "", number: "", date: "", total: 108000, category: "equipment" },
  },
  {
    kind: "message",
    text: `Estudio Benítez y Asociadas
Estimado cliente: adjuntamos los honorarios de noviembre
Liquidación de sueldos $ 60.000
Presentaciones mensuales $ 35.000
A transferir: $ 95.000
Fecha: 30/11/2026`,
    answer: { supplier: "Estudio Benítez y Asociadas", taxId: "", number: "", date: "2026-11-30", total: 95000, category: "other" },
  },
  {
    kind: "message",
    text: "Buenas tardes, pasé hoy por el gimnasio a desinfectar y fumigar las dos salas. Me quedó pendiente decirle el precio, mañana le confirmo. Fumigaciones Ñandubay",
    answer: { supplier: "Fumigaciones Ñandubay", taxId: "", number: "", date: "", total: "", category: "cleaning" },
  },
  {
    kind: "ticket",
    text: `MAXI KIOSCO Y BAZAR LA ESQUINA
Tique 0004-00155012
09/12/26 20:14
PILAS AA X4        8.400,00
LAMPARA LED 12W X3 13.500,00
TOTAL.............$ 21.900,00
Su pago c/tarjeta $ 21.900,00`,
    answer: { supplier: "MAXI KIOSCO Y BAZAR LA ESQUINA", taxId: "", number: "0004-00155012", date: "2026-12-09", total: 21900, category: "other" },
  },
  {
    kind: "ticket",
    text: `Distribuidora Espuma Brava
CUIT: 30-13333333-5
REMITO N° 0001-00000456
11/12/2026
Jabón líquido x 5 L ... 4 bidones
Papel en rollo ... 12 unidades
Documento sin valor comercial
Recibió: ............`,
    answer: { supplier: "Distribuidora Espuma Brava", taxId: "30-13333333-5", number: "0001-00000456", date: "2026-12-11", total: "", category: "cleaning" },
  },
  {
    kind: "ticket",
    text: `HIPER YACARE S.A.
CUIT Nro: 30-12222222-1
Fecha 14/12/2026
Nro. Ticket 00087120
ALCOHOL EN GEL 1L   2 x 6.900   13.800,00
BOLSA CONSORCIO     1 x 5.200    5.200,00
TOTAL SIN DESCUENTOS            19.000,00
DESCUENTO JUBILADOS             -1.900,00
TOTAL A ABONAR                  17.100,00`,
    answer: { supplier: "HIPER YACARE S.A.", taxId: "30-12222222-1", number: "00087120", date: "2026-12-14", total: 17100, category: "cleaning" },
  },
  {
    kind: "invoice",
    text: `FACTURA C
Nombre: VILLALBA DARIO
Electricista matriculado
CUIT: 20-83333333-0
Comprobante 00002-00000119
Fecha de emisión: 6/12/2026
Cliente: Gimnasio El Salto SRL
Recambio de tablero y térmicas 1 $ 240.000,00 $ 240.000,00
Cableado sala de spinning 1 $ 95.000,00 $ 95.000,00
Importe total: $ 335.000,00
CAE: 76123456789012 Vto. CAE: 16/12/2026`,
    answer: { supplier: "VILLALBA DARIO", taxId: "20-83333333-0", number: "00002-00000119", date: "2026-12-06", total: 335000, category: "repairs" },
  },
  {
    kind: "invoice",
    text: `Pixelway Ads Ltd.
Receipt for Gimnasio El Salto
Payment date: Nov 30, 2026
Reference number: PXW-88120
Campaign: Summer pass, 12,400 impressions
Amount billed: US$ 45.20
VAT: US$ 0.00`,
    answer: { supplier: "Pixelway Ads Ltd.", taxId: "", number: "PXW-88120", date: "2026-11-30", total: 45.2, category: "advertising" },
  },
  {
    kind: "invoice",
    text: `METALURGICA DON ITALO SRL
30-11111111-8
FACTURA A 0010-00003321
Lugar y fecha: Barranqueras, 27 de noviembre de 2026
Sres. Gimnasio El Salto SRL CUIT 30-14444444-9
Banco plano reforzado x2 620.000,00
Soporte para discos x1 148.000,00
Subtotal 768.000,00
IVA 21 % 161.280,00
Percep. IIBB 2,5 % 19.200,00
TOTAL PESOS 948.480,00`,
    answer: { supplier: "METALURGICA DON ITALO SRL", taxId: "30-11111111-8", number: "0010-00003321", date: "2026-11-27", total: 948480, category: "equipment" },
  },
  {
    kind: "invoice",
    text: `Bill from: Cardio Parts Online
Bill to: Gimnasio El Salto
Order no. 5521-A
Date: 2026-12-02
Treadmill belt, 1 pc — ARS 210,000.00
Lubricant, 2 pcs — ARS 36,000.00
Grand total — ARS 246,000.00`,
    answer: { supplier: "Cardio Parts Online", taxId: "", number: ["5521-A", "5521"], date: "2026-12-02", total: 246000, category: ["repairs", "equipment"] },
  },
  {
    kind: "bill",
    text: `AGUAS DEL ITÁ S.A.
Factura de servicios sanitarios
CUIT 30-19999999-7
Comprobante N° 0102-00450098
Usuario: GIMNASIO EL SALTO SRL
Bimestre 06/2026
Fecha de emisión: 20/11/2026
Consumo 64 m3 $ 41.300,00
Cloacas $ 20.650,00
Deuda anterior $ 0,00
IMPORTE A PAGAR HASTA EL 10/12/2026 $ 61.950,00
Importe después del vencimiento $ 63.800,00`,
    answer: { supplier: "AGUAS DEL ITÁ S.A.", taxId: "30-19999999-7", number: "0102-00450098", date: "2026-11-20", total: 61950, category: "utilities" },
  },
  {
    kind: "bill",
    text: `Resumen de tu servicio
Telefonía Quebracho
Línea terminada en 4410
Plan comercio 50 GB $ 28.900
Excedente de datos $ 3.100
Este mes: $ 32.000
El mes pasado: $ 28.900
Emitido el 1 de diciembre de 2026`,
    answer: { supplier: "Telefonía Quebracho", taxId: "", number: "", date: "2026-12-01", total: 32000, category: "utilities" },
  },
  {
    kind: "bill",
    text: `GAS PILAGÁ
Fecha 03-12-2026
Liquidación 77120045
Cliente 10-2231
2 tubos de 45 kg
Precio por tubo $ 98.000
Neto $ 196.000
Flete bonificado
A abonar $ 196.000`,
    answer: { supplier: "GAS PILAGÁ", taxId: "", number: ["77120045", ""], date: "2026-12-03", total: 196000, category: "utilities" },
  },
  {
    kind: "bill",
    text: `Recibí del Gimnasio El Salto la suma de pesos seiscientos cincuenta mil ($ 650.000)
por el alquiler del depósito de calle Urunday 88
correspondiente a diciembre
Resistencia, 2/12/2026
Firma y aclaración: Omar Falcón
DNI 80.111.222`,
    answer: { supplier: "Omar Falcón", taxId: "", number: "", date: "2026-12-02", total: 650000, category: "rent" },
  },
];
