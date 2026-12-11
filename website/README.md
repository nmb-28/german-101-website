# Kochen ein Pfannkuchen mit mich!

A German class website where you bake a pancake. Each of the 6 steps unlocks one page about me.

## Files
- `index.html`: everything on the page. **All page text lives in the `<template data-page="…">` blocks at the bottom.**
- `css/styles.css`: colors, fonts and layout. The color variables are at the top.
- `js/main.js`: the step rail (the little pancake that moves between steps), the page pop-up and the loading screen.
- `js/steps.js`: the 6 interactive baking steps.
- `images/`: put photos here (create the folder).

## Which step shows which page
| Step | Action | Page |
|---|---|---|
| 1 | Schlagen die Eier auf. | Wer bin ich? (Kapitel 1) |
| 2 | Rühren Mehl und Zucker um. | Meine VIP (Kapitel 1) |
| 3 | Schokostückchen dazugeben | Kleidung und Klima (Kapitel 2) |
| 4 | Teig in die Pfanne gießen | Was ich esse? (Kapitel 3) |
| 5 | Pfannkuchen wenden | Wo wohne und lerne ich? (Kapitel 4) |
| 6 | Servieren: auf den Teller, dann Butter und Sirup | Mein Projekt |
| + | Nachschlag (end of the page) | Extra page of your choice |

## Placeholders
- Anything with a striped "PLATZHALTER" box (`class="ph"`) or a dashed yellow underline (`class="ph-inline"`) still needs real content.
- `[Dein Name]`, `[Deutsch-Kurs]`, `[Kursname]` and `[Universität]` appear in the header, the start screen and the footer.
- To add a photo, replace a `<div class="photo-ph" …>…</div>` with
  `<img src="images/1-ich.jpg" alt="Short description" style="--ar: 4 / 5">`.
  The first photo on each page is also used automatically as the thumbnail on that step's card.

Expected photo filenames: `1-ich`, `2-vip`, `3-outfit`, `3-winter`, `3-fruehling`, `3-sommer`, `3-herbst`, `4-essen`, `5-haus`, `5-mitbewohner`, `5-mitbewohner-2`, `5-mitbewohner-3`, `5-pitt`, `7-poster`, `8-extra` (.jpg).

## Viewing it
Double-clicking `index.html` works. To publish it, upload the whole folder to any static host (GitHub Pages, Netlify Drop, etc.).
