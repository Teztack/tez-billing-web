import type { ReactNode } from "react";
import { getSite } from "@/api/public/site.api";
import { PoweredByTeztack } from "@/components/brand/TeztackLogo";
import { AppShell, type NavGroup, type NavItem } from "@/components/layout/AppShell";
import {
  BillingIcon,
  BillsIcon,
  CatalogIcon,
  DayCloseIcon,
  DuesIcon,
  OffersIcon,
  ReadBillsIcon,
  ExpensesIcon,
  HelpIcon,
  PurchasesIcon,
  ReportsIcon,
  ReturnsIcon,
  SettingsIcon,
  StockIcon,
  SuppliersIcon,
  Users,
  House as HomeIcon,
  PlusIcon,
} from "@/assets/icons";
import { serverEnv } from "@/config/env";
import { LinkButton } from "@/components/ui";
import { CommandPalette } from "@/features/shell/CommandPalette";
import { UserMenu } from "@/features/shell/UserMenu";

const REVALIDATE_S = 60;

const GROUPS: NavGroup[] = [
  { label: "Start", items: [{ href: "/dashboard", label: "Home", icon: HomeIcon }] },
  {
    label: "Sell",
    items: [
      { href: "/pos", label: "Billing", icon: BillingIcon },
      { href: "/bills", label: "Bills", icon: BillsIcon },
      { href: "/returns", label: "Returns", icon: ReturnsIcon },
      { href: "/offers", label: "Offers", icon: OffersIcon },
    ],
  },
  {
    label: "Customers",
    items: [
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/dues", label: "Dues", icon: DuesIcon },
    ],
  },
  {
    label: "Stock",
    items: [
      { href: "/catalog", label: "Catalog", icon: CatalogIcon },
      { href: "/stock", label: "Stock", icon: StockIcon },
      { href: "/purchases", label: "Purchases", icon: PurchasesIcon },
      { href: "/suppliers", label: "Suppliers", icon: SuppliersIcon },
      { href: "/read-bills", label: "Read bills", icon: ReadBillsIcon },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/expenses", label: "Expenses", icon: ExpensesIcon },
      { href: "/day-close", label: "Day close", icon: DayCloseIcon },
      { href: "/reports", label: "Reports", icon: ReportsIcon },
    ],
  },
];

const SECONDARY_NAV: NavItem[] = [
  { href: "/support", label: "Help and support", icon: HelpIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

/** Every page by name, for search anything (Ctrl+K). */
const PAGES = [...GROUPS.flatMap((g) => g.items), ...SECONDARY_NAV].map(({ href, label }) => ({ href, label }));

/* Staff screens: the sidebar frame (signed-in only — the middleware sends visitors to /login). */
export default async function StaffLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return (
    <AppShell
      siteName={site.name}
      homeHref="/dashboard"
      groups={GROUPS}
      secondaryNav={SECONDARY_NAV}
      search={<CommandPalette slug={tenant} pages={PAGES} />}
      action={
        <LinkButton href="/pos" variant="primary" icon={PlusIcon}>
          New bill
        </LinkButton>
      }
      user={<UserMenu slug={tenant} />}
      foot={<PoweredByTeztack />}
    >
      {children}
    </AppShell>
  );
}
