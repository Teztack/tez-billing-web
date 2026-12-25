# ADR-0005: QR codes and scanning with the camera

- Status: accepted (needs a `qrcode-generator` entry in tez-forge `stack.json`)
- Date: 2026-12-24

## Context

The owner wants three things at the counter: scan items with the phone's or laptop's camera when there is no
barcode scanner, show a UPI QR with the bill amount so the customer pays from any UPI app, and print a QR on each
invoice that opens the e-bill online.

## Decision

- **Drawing QR codes: `qrcode-generator@1.4.4`** (MIT, no dependencies, ~20 KB, stable for years), pinned. The
  `QrCode` component draws it as one SVG path, crisp on screen and paper.
- **UPI**: the store's UPI ID is a store setting (`upiId`, API migration 0023). The pay QR carries the NPCI
  `upi://pay` link with the amount (`lib/upi.ts`). The counter's UPI button shows it before saving; an invoice with
  money still owed prints it.
- **E-bill QR**: a final bill's invoice prints a QR of its e-bill link (`POST /bills/:id/link`, API ADR-0005).
- **Camera scan**: the browser's built-in `BarcodeDetector` (Chrome, Edge, Android) reads QR codes and the usual
  barcodes (EAN-13, Code 128…) from the camera. No package. Where the browser lacks it (Firefox, Safari on a
  computer) the button says so and the scan box still works with a hardware scanner or typing.

## Consequences

- No running cost, nothing sent anywhere: the camera picture stays in the browser.
- A UPI payment is not confirmed automatically (that needs a payment gateway): the cashier sees it on the
  customer's phone, then saves the bill.
