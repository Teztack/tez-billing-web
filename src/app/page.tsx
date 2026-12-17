import type { Metadata } from "next";
import { BarcodeIcon, BillingIcon, CatalogIcon, HoldIcon, PercentIcon, WalletIcon } from "@/assets/icons";
import { TeztackLogo, TezMark } from "@/components/brand/TeztackLogo";
import { FindStore } from "@/features/platform/FindStore";

export const metadata: Metadata = {
  title: "Tezretail by Teztack — billing for clothing stores",
  description: "GST billing, size and colour stock, and a website for every store. Made by Teztack.",
};

/*
  The platform home: the address with no store in it. Teztack's own page, so the
  brand blue is used here (and only here). Stores live at <store>.<domain>.
*/

const FEATURES = [
  { icon: <BarcodeIcon />, title: "Barcode billing", text: "Scan, or search by name, style code or SKU. Scan again to add one more." },
  { icon: <BillingIcon />, title: "GST invoices", text: "CGST and SGST, or IGST across states, from HSN slabs you control. Thermal or A4." },
  { icon: <CatalogIcon />, title: "Sizes and colours", text: "One style, its whole size × colour grid, SKUs and barcodes generated for you." },
  { icon: <WalletIcon />, title: "Split payments", text: "Cash, UPI, card, wallet and credit (udhar) on one bill, with what each customer owes." },
  { icon: <HoldIcon />, title: "Many counters", text: "Hold a bill at one counter, finish it at another; every screen updates live." },
  { icon: <PercentIcon />, title: "Discount control", text: "Limits per role; a manager's PIN approves anything above a cashier's limit." },
];

export default function PlatformHome() {
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-5">
          <TeztackLogo className="text-xl text-fg" />
          <span className="text-sm text-muted">Tezretail</span>
        </div>
      </header>
      <main id="main" className="bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-12 pb-20 md:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col gap-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">Tezretail by Teztack</p>
            <h1 className="text-4xl font-bold tracking-tight text-fg md:text-5xl">Billing software for clothing stores.</h1>
            <p className="max-w-xl text-lg text-muted">GST billing at the counter, stock by size and colour, and a website for every store — in one place.</p>
            <FindStore />
          </div>
          <div
            aria-hidden="true"
            className="hidden aspect-square w-72 items-center justify-center justify-self-center rounded-[3rem] bg-brand text-brand-fg shadow-sm md:flex"
          >
            <TezMark className="h-36 w-auto" />
          </div>
        </div>
      </main>
      <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-5 py-16">
        <h2 id="features-heading" className="mb-8 text-2xl font-semibold tracking-tight text-fg">
          What Tezretail does today
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-card border border-line bg-surface p-5 shadow-sm">
              <span aria-hidden="true" className="mb-3 flex size-9 items-center justify-center rounded-lg bg-brand text-brand-fg [&_svg]:size-4">
                {f.icon}
              </span>
              <h3 className="font-semibold text-fg">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-5 text-sm text-muted">
          <TeztackLogo className="text-fg" />
          <span>© Teztack</span>
        </div>
      </footer>
    </div>
  );
}
