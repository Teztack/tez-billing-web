/*
  Every icon the app uses (ADR-0002, Lucide). Screens import from here, never
  from lucide-react directly, so the set can change in one file. Icons next to
  text are decorative: render them with aria-hidden. Icon-only buttons need a label.
*/

export {
  Barcode as BarcodeIcon,
  CalendarDays as CalendarIcon,
  ChevronRight as ChevronRightIcon,
  ChartColumn as ReportsIcon,
  CircleAlert as AlertIcon,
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
  ReceiptText as BillingIcon,
  RotateCcw as ReturnsIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  Shirt as CatalogIcon,
  Trash2 as DeleteIcon,
  User as UserIcon,
  Wallet as WalletIcon,
} from "lucide-react";
