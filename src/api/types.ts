/* Shapes the backend returns (see the API repo's docs/API.md and openapi.snapshot.json). Retail shapes: retail.types.ts. */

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
