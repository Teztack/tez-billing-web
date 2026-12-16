import { apiPath, request } from "@/lib/api-client";

/* Account zone: who I am here (my role decides which screens and actions I see). */

export interface Me {
  userId: string;
  name: string;
  email: string;
  /** owner = Owner, admin = Manager, member = Cashier */
  role: "owner" | "admin" | "member";
}

export const getMe = async (slug: string) => (await request<{ data: Me }>(apiPath(slug, "account", "/me"))).data;
