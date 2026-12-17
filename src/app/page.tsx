import type { Metadata } from "next";
import { BarcodeIcon, BillingIcon, CatalogIcon, HoldIcon, PercentIcon, WalletIcon } from "@/assets/icons";
import { TezMark } from "@/components/brand/TeztackLogo";
import { SiteShell } from "@/components/layout/SiteShell";
import { Card, SectionHeader } from "@/components/ui";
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
  { icon: BarcodeIcon, title: "Barcode billing", text: "Scan, or search by name, style code or SKU. Scan again to add one more." },
  { icon: BillingIcon, title: "GST invoices", text: "CGST and SGST, or IGST across states, from HSN slabs you control. Thermal or A4." },
  { icon: CatalogIcon, title: "Sizes and colours", text: "One style, its whole size × colour grid, SKUs and barcodes generated for you." },
  { icon: WalletIcon, title: "Split payments", text: "Cash, UPI, card, wallet and credit (udhar) on one bill, with what each customer owes." },
  { icon: HoldIcon, title: "Many counters", text: "Hold a bill at one counter, finish it at another; every screen updates live." },
  { icon: PercentIcon, title: "Discount control", text: "Limits per role; a manager’s PIN approves anything above a cashier’s limit." },
];

export default function PlatformHome() {
  return (
    <SiteShell siteName="teztack" nav={[{ href: "/#features", label: "Features" }]}>
      <div className="flex flex-col gap-20">
        <section aria-labelledby="hero-heading" className="grid items-center gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            <p className="text-sm font-medium text-muted">Tezretail by Teztack</p>
            <h1 id="hero-heading" className="text-4xl font-semibold text-fg sm:text-5xl">
              Billing software for clothing stores.
            </h1>
            <p className="max-w-prose text-lg text-muted">
              GST billing at the counter, stock by size and colour, and a website for every store — in one place.
            </p>
            <FindStore />
          </div>
          <div aria-hidden className="hidden size-72 place-items-center justify-self-center rounded-card bg-brand text-brand-fg shadow-pop md:grid">
            <TezMark className="h-36 w-auto" />
          </div>
        </section>
        <section id="features" aria-labelledby="features-heading" className="scroll-mt-24">
          <SectionHeader
            id="features-heading"
            title="What Tezretail does today"
            description="Everything a clothing store needs at the counter, ready on day one."
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: IconComponent, title, text }) => (
              <Card key={title} as="li">
                <span aria-hidden className="mb-4 grid size-10 place-items-center rounded-control bg-brand text-brand-fg">
                  <IconComponent className="size-5" />
                </span>
                <h3 className="font-semibold text-fg">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </Card>
            ))}
          </ul>
        </section>
      </div>
    </SiteShell>
  );
}
