import { useState } from 'react';

export const REQUEST_PAGE_SIZES = [20, 50, 100];

export function useRequestPaging() {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(REQUEST_PAGE_SIZES[0]);
  return {
    page,
    pageSize,
    offset: page * pageSize,
    reset: () => setPage(0),
    table: (count) => ({
      withPagination: true,
      count,
      page,
      pageSize,
      rowsPerPageOptions: REQUEST_PAGE_SIZES,
      onChangePage: (_, p) => setPage(p),
      onChangeRowsPerPage: (size) => { setPageSize(Number(size)); setPage(0); },
    }),
  };
}
