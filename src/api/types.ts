/* Shapes the backend returns (see the API repo's docs/API.md and openapi.snapshot.json). */

export interface Project {
  id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  /** Money in integer minor units (cents) — format with lib/format.ts */
  budgetMinor: number;
  currency: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PageInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface Paged<T> {
  data: T[];
  page: PageInfo;
}

export interface Site {
  id: string;
  slug: string;
  name: string;
  status: string;
  timezone: string;
}
