// Three receipts to try the page. Everybody here is invented. The dates move with today, so they never get old.

export function examples(today = new Date()) {
  const date = (ago, how) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago).toLocaleDateString("en-US", { month: "long", day: "numeric", ...how });
  const full = ago => date(ago, { year: "numeric" });

  return {
    "An invoice": `INVOICE B
CAPYBARA CLEANING SUPPLIES
Tax ID (CUIT) 30-12345678-1
Invoice No. 0003-00001234
Date: ${full(3)}
Customer: El Salto Gym
Bleach 5 L x 10 $ 30,000.00
Disinfectant x 5 $ 15,000.00
Subtotal $ 45,000.00
VAT 21% $ 9,450.00
TOTAL $ 54,450.00`,
    "A message": `Hi! The treadmill repair was 180 thousand
but I can do 150 thousand if you pay in cash
I came by on ${date(2)}, in the morning
I changed the belt and the back roller
Thanks, Nick from Motors and Belts`,
    "One with problems": `VIZCACHA PEST CONTROL
Tax ID (CUIT) 30-71123456-8
Receipt No. 000412
Date: ${full(-2)}
Pest control, two rooms
TOTAL US$ 120.00`,
  };
}
