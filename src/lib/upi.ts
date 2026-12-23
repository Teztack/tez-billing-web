/*
  The UPI payment link a pay QR carries (NPCI's upi://pay format): the store's UPI ID, its name, the amount and a
  note. Any UPI app (GPay, PhonePe, Paytm, BHIM) opens it with the amount filled in.
*/

const PAISE = 100;

export function upiPayLink(opts: { upiId: string; payeeName: string; amountMinor: number; note: string }): string {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.payeeName,
    am: (opts.amountMinor / PAISE).toFixed(2),
    cu: "INR",
    tn: opts.note,
  });
  return `upi://pay?${params.toString()}`;
}
