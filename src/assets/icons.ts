/*
  THE icon set: Lucide (https://lucide.dev/icons, ADR-0002). Screens import icons from here, never from
  "lucide-react" directly (lint), so the set can change in one file.

    import { Plus } from "@/assets/icons";
    <Plus aria-hidden className="size-4" />

  Sizes: size-4 in buttons, inputs and text · size-5 in navigation and headers · size-6 inside empty states.
  Decorative icons get aria-hidden; an icon-only button needs an aria-label. One stroke width everywhere.

  The named aliases below are the app's vocabulary: the same concept always uses the same icon
  (BillingIcon is the counter everywhere, ReturnsIcon every return, HelpIcon support).
*/
export * from "lucide-react";
export type { LucideIcon as Icon } from "lucide-react";
export {
  Barcode as BarcodeIcon,
  Calculator as DayCloseIcon,
  CalendarDays as CalendarIcon,
  ChevronRight as ChevronRightIcon,
  ChartColumn as ReportsIcon,
  CircleAlert as AlertIcon,
  Coins as ExpensesIcon,
  Scale as DuesIcon,
  BadgePercent as OffersIcon,
  Factory as SuppliersIcon,
  Files as BillsIcon,
  Hash as HashIcon,
  LifeBuoy as HelpIcon,
  LogOut as SignOutIcon,
  Minus as MinusIcon,
  Package as StockIcon,
  PauseCircle as HoldIcon,
  Percent as PercentIcon,
  Phone as PhoneIcon,
  Plus as PlusIcon,
  Printer as PrintIcon,
  Truck as PurchasesIcon,
  ReceiptText as BillingIcon,
  ScanText as ReadBillsIcon,
  RotateCcw as ReturnsIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  Shirt as CatalogIcon,
  Trash2 as DeleteIcon,
  User as UserIcon,
  Wallet as WalletIcon,
} from "lucide-react";
