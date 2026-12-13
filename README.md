# LTO Barcode Generator

[Open the app](https://yamind.github.io/lto-barcode-generator/)

A small, dependency-free, entirely client-side LTO barcode generator for Avery 6577 / 6571 labels. Open `index.html` directly in a modern browser, or run `npm start` and visit http://localhost:8080 for a stable browser storage origin.

## Included

- LTO-8 regular L8 / WORM LY, LTO-9 L9 / LZ, and LTO-10 (30 TB) LA / LH.
- Universal LTO Cleaning / CU labels, starting at CLN001CU. Selecting Cleaning sets prefix CLN and start 1; the generation becomes Universal LTO. Cleaning IDs run through CLN999CU, with overflow rejected. Prefix and suffix are fixed for this type.
- Six-character volume IDs with prefix, zero-padded numbers, and suffix; 1–200 labels per batch.
- Avery 6577 Letter sheets, 2 columns × 16 rows, 3 × 5/8 inch labels.
- Compact color text, monochrome and label comments, top or bottom barcode, custom prefix/suffix colors.
- Code 39 with 0.423 mm nominal narrow elements, 2.75:1 ratio, 10-module quiet zones, and 11.1 mm bars. Check digit defaults off. Configurations that cannot fit are rejected.
- Exact vector print output, multi-page previews, skip positions for partial sheets, alignment offsets, and a diagnostic grid. Labels fill down the left column, then down the right column (1–16 left, 17–32 right). Skipped positions follow the same order on the first sheet.
- Local batch history, duplicate volume warnings across media types, next sequence, JSON export/import. Import merges records without deleting existing history.

The default data-label sequence begins at B00001. Choose the next unused start number when adding tapes to an existing inventory. Existing tape assignments are not automatically entered into history; record them before relying on duplicate-number warnings.

## Printing

Use Print / Save PDF. Choose US Letter portrait, 100% / Actual Size, no browser margins, and no browser headers or footers. Enable background graphics if needed. Do not use Fit to page. Test against a sheet on plain paper first, then scan one label in the actual tape library before applying a batch.

The compact layout has 11.1 mm barcode bars, a 2.75 mm human-readable strip, and approximately 1.01 mm clearance above and below. Offsets start at zero using actual Avery template positions. Positive offsets move right/down; they do not match the signs or baseline of tapelabel.de. Label guide outlines are preview-only unless diagnostic printing is enabled. Horizontal inset reserves edge clearance; it never changes the Avery column pitch or silently shrinks the barcode.

Browser PDF/printing keeps all generation local. No application backend, account, remote scripts, fonts, analytics, or data-upload requests are required. Direct file opening can have browser-specific storage behavior; a stable local HTTP origin is recommended for persistent history.

## History

Printing does not reserve numbers: cancelled dialogs cannot reliably be distinguished from completed printing. Record a batch when its labels are assigned, then use Continue. Continue finds the highest recorded number for that prefix/suffix across all generations and media types. Conflicting volume IDs can be reprinted but cannot be recorded again. The history is local, not a shared inventory; export backups and coordinate numbering if multiple computers are used.

## Checks

Run `npm test` for generation, limits, page allocation, barcode geometry, comment escaping and print guide isolation. `node --check app.js` checks browser script syntax. See NOTICE.md for sources and LICENSE for GPL-3.0 terms.

## GitHub Pages

This app can be hosted directly on GitHub Pages. No build, package installation, or server-side runtime is required.

1. Publish the project files to your repository's `main` branch, keeping `index.html` in the root.
2. In **Settings → Pages**, choose **Deploy from a branch**, `main`, and `/(root)`, then save.
3. Open the website URL shown by GitHub after deployment completes.

The included `.nojekyll` file tells GitHub Pages to serve these static files directly. Relative asset paths support a repository project URL as well as a custom domain.

History remains in each visitor's browser and is not uploaded to GitHub. Export your history from the local app and import it on the published site to transfer your records. Separate browsers and devices do not share assigned numbers automatically.

## AI-assisted development

This project was developed with assistance from OpenAI's ChatGPT/Codex for implementation, label layout refinements, tests, and documentation, guided by the project maintainer's requirements and feedback. Original project attribution and license terms are retained in `NOTICE.md` and `LICENSE`.
