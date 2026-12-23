import type { AttributeDefinition } from "@/api/retail.types";

/* The mock catalog's attributes: empty until the clothing set is installed (as a new store starts). */

const def = (key: string, label: string, extra: Partial<AttributeDefinition>): AttributeDefinition => ({
  id: `attr-${key}`,
  key,
  label,
  type: "enum",
  level: "style",
  isAxis: false,
  isRequired: false,
  options: [],
  domain: "clothing",
  sortOrder: 0,
  ...extra,
});

export const CLOTHING: AttributeDefinition[] = [
  def("category", "Category", { options: ["Kurta", "Saree", "Shirt", "Jeans", "T-shirt", "Kids wear"], sortOrder: 1 }),
  def("brand", "Brand", { type: "text", sortOrder: 2 }),
  def("size", "Size", { level: "variant", isAxis: true, options: ["XS", "S", "M", "L", "XL", "XXL"], sortOrder: 3 }),
  def("color", "Colour", { level: "variant", isAxis: true, options: ["White", "Black", "Navy", "Red", "Green"], sortOrder: 4 }),
];

let installed: AttributeDefinition[] = [];

export const mockAttributes = () => installed;
export function installClothing() {
  const added = installed.length === 0 ? CLOTHING.length : 0;
  installed = CLOTHING;
  return added;
}
