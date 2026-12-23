/*
  Paging a list the API sends whole (dues, recent credit notes): the rows of one page and the page info the
  Pagination control shows. A page past the end shows the last one.
*/

export const CLIENT_PAGE_SIZE = 20;

export function pageOfRows<T>(rows: readonly T[], page: number, pageSize = CLIENT_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    rows: rows.slice((current - 1) * pageSize, current * pageSize),
    info: { page: current, pageSize, totalCount: rows.length, totalPages },
  };
}
