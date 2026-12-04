# How to add the site logo

Until the real artwork is in the project, the site shows a **green-and-gold
text badge** wherever the logo belongs (top of the home page, the header and
the login page).

To use the real logo, save it as:

```
src/assets/logo.png
```

Then run `npm run build` again. The image is picked up automatically in all
three places — no code changes needed. (The build runs `scripts/logo.mjs`,
which writes `src/assets/logoUrl.ts` for you. Do not edit that file by hand.)

Requirements for the image:

- **Transparent background (required).** The site is dark, so a logo saved
  with a white or coloured background shows as a square around the badge.
  Export as PNG with transparency — not JPG.
- **Square**, for example 1600×1600 or 1024×1024.
- Keep a little empty margin around the circular badge so it is not cropped.
- Under about 1 MB; the image is embedded into the single output file.

To go back to the text badge, delete `src/assets/logo.png` and rebuild.
