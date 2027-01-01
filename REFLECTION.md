# Reflection

## What was hardest

Deciding what the AI is not allowed to do.

The usual way is to give it the receipt and ask for the total. The problem is that a wrong total looks the same as a right one, and I already had a project that filled the gaps with a fixed number. So I changed the question: not "how much is it?" but "on which line is it?". That took away the invented numbers, and moved the difficulty to other places. A person does not write in lines: "la correa 20 mil, el motor 60 mil, todo 85 mil" is one line with three amounts, so before asking anything I have to cut the text where a person would breathe. And when I cut too much, "Punto de Venta: 00003 Comp. Nro: 00001234" stopped being a receipt number.

The idea did not save me from the old mistake either. When the answer was 0, "the paper does not say it", my code looked for the value on the next line, and the line after 0 is line 1. So it copied whatever was at the top of the receipt. It was about to do exactly what my API does. A test found it.

## What surprised me

My own rules. With the 20 receipts that I had while I wrote them, they found 15 totals of 20 and every category. With 20 new receipts, they found 8 totals and 9 categories. The code was the same. Without noticing, I had written rules for my examples and not for receipts. I had read about this in machine learning, but it is different when the number that falls is yours.

It also answered a question of the assignment, if the AI is useful here or is an ornament. Where the rules get 20 of 20, like the tax ID, I do not need it. Where they get 8 of 20, I do: the AI found between 15 and 19 of those totals.

But that was not its first result. All my tests were green, I opened the page in my Chrome, and with my own example the AI left the date and the total empty. The tests could not see it, because in them the AI is a stand-in. And the problem was not that the AI is small. I was asking it for things that were not there, showing it an example full of zeros, and offering it the 30 of "December 30" as if it were money. It got better when I gave it less to do.

## What I would do differently

Write the exam first. I wrote it after the rules, and it was the first thing that told me something true. And I would ask for real receipts, because I know too well how I write the invented ones.

I would also distrust a green test sooner. The one that said "it fits on a phone" could not fail, because of the way it measured, and behind it there was a real error. Now, when I write a test, I break the code to see it fail at least once.
