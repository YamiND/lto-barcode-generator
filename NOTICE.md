# Attribution and license

LTO Barcode Generator is distributed under GPL-3.0-or-later; see LICENSE.

The six-character prefix + zero-padded sequence + suffix naming approach and HOT color palette are adapted from [ixs/lto-barcodes](https://github.com/ixs/lto-barcodes), licensed GPL-3.0. Its original color definitions are retained in vendor/reference-colors.json. The browser implementation, Code 39 encoder, print renderer, and interface are implemented here without its PHP or FPDF runtime.

The media identifiers and barcode dimensions follow [IBM LTO label documentation](https://www.ibm.com/docs/en/ts4500-tape-library/1.12.3?topic=media-lto-bar-code-labels). LA and LH refer to 30 TB generation 10 media; PA generation 10 media is outside this app's current scope.

Avery 6577 positions were measured from the official Avery 6577 PDF template: Letter 612 × 792 pt; label origins x = 60.75 and 335.2998 pt, y = 36 + 45r pt; each label 216 × 45 pt. See also [Avery's template](https://www.avery.com/templates/6577).

Avery, LTO, IBM and other names remain trademarks of their owners. This app is not affiliated with those companies.

## AI-assisted development

OpenAI's ChatGPT/Codex assisted with the client-side implementation, label layout refinements, automated tests, and documentation. Development was guided by the project maintainer's requirements and feedback. This acknowledgment does not change the project's license or the attribution owed to its original sources.
