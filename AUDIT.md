# Accessibility and speed

## On the published page

Measured on January 1, 2027, at https://gustavoffc.github.io/show-me-the-receipts/. Lighthouse ran on PageSpeed Insights in mobile mode, and [this is its report](https://pagespeed.web.dev/analysis/https-gustavoffc-github-io-show-me-the-receipts/zuwy2y6hbnqx9zvp2b5zs8?form_factor=mobile&hl=en).

| | Result |
|---|---|
| Lighthouse, performance | 100 |
| Lighthouse, accessibility | 100 |
| Lighthouse, best practices | 100 |
| Lighthouse, SEO | 100 |
| First and biggest content on the screen | 0.9 s |
| How much the page moves while it loads | 0 |
| WAVE, errors | 0 |
| WAVE, contrast errors | 0 |
| WAVE, alerts | 1: there is a text for browsers without JavaScript, and it is there on purpose |

| Lighthouse | WAVE |
|---|---|
| ![Lighthouse: 100 in performance, accessibility, best practices and SEO](docs/img/lighthouse.jpg) | ![WAVE: no errors, no contrast errors and one alert](docs/img/wave.jpg) |

You can [repeat the one of WAVE](https://wave.webaim.org/report#/https://gustavoffc.github.io/show-me-the-receipts/).

## On my computer

Imitating a slow phone: 4G with 150 ms of delay, a processor four times slower, and the files compressed like GitHub Pages does.

| | Result | What is asked |
|---|---|---|
| First content on the screen | 0.8 s | less than 1.8 s |
| Biggest content on the screen | 0.8 s | less than 2.5 s |
| How much the page moves while it loads | 0.03 at most, and 0.05 in a narrow window when the button to download the AI appears | less than 0.1 |
| Weight of everything | 69 KB | |
| Lowest contrast of a text | 5.86 | 4.5 |
| Smallest thing to press | more than 24 pixels | 24 pixels |
| Sideways scroll at 320, 360, 412, 768 and 1280 pixels | none | none |
| More space between letters, words and lines | nothing is lost | nothing is lost |

I checked the contrast in three widths and in three moments: the empty page, a receipt with problems next to a list, and a value written by hand. Then I put a bad color on purpose, to know that the check could find it. It did.

<img src="docs/img/phone.png" width="360" alt="The page on a phone of 360 pixels: the receipt with its hands, and the copy below">

## What I changed because of it

**WAVE was looking at a page without colors.** The first time it gave no errors, but the picture next to the result was a white page with no styles. WAVE opens a copy of the page at its own address, and the rule that stops my page from calling other places also stopped its styles there. So "no contrast errors" did not mean anything. I allowed the styles from my own address, measured again, and now the result is about the real page.

**A line of `#` could freeze the page.** Some receipts use one to separate their parts. With a few thousand of them, or a very long number, one of my patterns started again from every character. I found it by accident: a test that measures time failed on GitHub while I was trying to go back to an older version. It was easier to believe that GitHub was slow. The test now has those cases too, and takes 20 times less.

**The page jumped when its letters arrived.** On a phone it moved 0.150, and more than 0.1 is a problem. I blamed the wrong thing twice: first having the typefaces in separate files, and then the buttons of the examples, that the code added late. What gave me the answer was measuring what moved, when and how much. Until a typeface arrives the browser uses a common one, much wider, so the title took two lines and then one. Now the common one is made as narrow (`size-adjust` in `style.css`). With ten sizes of screen and the typefaces late on purpose, it moves 0.021 at most.

**The arrows of the keyboard got stuck.** To correct a value, you choose its line in a list. When the chosen line said nothing, the page jumped away from it by itself. The arrows go one line at a time, so some lines could never be reached. With a mouse it worked, and I did not see it until I did the whole page with keys only. Now the line stays where you put it, even if there is nothing to copy there.

**A very long name made the page scroll sideways.** The message "Saved: …" did not cut it. I had a test for that, and it could not fail on a phone: it compared the page with a width that grows together with the page. I corrected the test, saw it fail, and then corrected the page.

**The download of the AI was going to talk a hundred times.** The text with the percentage was in a place that screen readers read each time it changes. Now that text changes twice, at the beginning and at the end, and the percentage is in the bar, for whoever asks for it.

**The page gave the answer before having it.** While the AI was still reading, each empty value already said that it was not on the paper. Now the copy is switched off until the reading ends, also for the keyboard and for a screen reader.

**A long receipt lost its end.** The box cut what you pasted at 8000 letters without saying anything, and the total is usually at the end. There is no limit now. If it is too long for the AI, the rules read it.

## With the keyboard alone

| Where | Key | What happens |
|---|---|---|
| The box for the receipt | `Tab` | Goes to "Read it" |
| "Read it" | `Enter` | Reads. While the AI works, the focus waits on "Do not wait for the AI" |
| "Read it", with the box empty | `Enter` | The focus goes back to the box, with a message next to it |
| The reading ends | | The focus goes to the title of the copy, and the result is announced |
| Each value | `Tab` | Goes to its line, and then to the next value |
| The line of a value | arrows | Choose another line, and the value changes |
| "Save expense", with something wrong | `Enter` | The focus goes to the first value that needs a correction, with its reason |
| "Save expense" | `Enter` | Saves, announces it, and the focus goes back to the box for the next receipt |
| "Delete" | `Enter` | Deletes, and the focus waits on "Undo" |

I did the whole table with keys only. One of the browser tests repeats the way from the box to the saved expense each time, so that part cannot break without me knowing.

## What I did not test

A real screen reader, Safari and Firefox. The page uses the native controls of the browser, which helps, but it is not the same as trying it.
