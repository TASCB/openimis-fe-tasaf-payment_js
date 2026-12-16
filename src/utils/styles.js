export const defaultPageStyles = (theme) => ({
  page: {
    ...theme.page,
    // Equal-width searcher columns;
    // No overflow/ellipsis - long values wrap rather than being clipped.
    '& table': { tableLayout: 'fixed' },
    '& table th': { whiteSpace: 'nowrap' },
  },
});

// Under the equal-width rule a selection bullet would take a full column share; keep it narrow.
export const BULLET_COLUMN = { '& table tr > *:first-child': { width: 56 } };

export const defaultFilterStyles = (theme) => ({
  form: {
    padding: 0,
  },
  item: {
    padding: theme.spacing(1),
  },
});
