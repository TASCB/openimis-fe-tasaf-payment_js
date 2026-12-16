import React, { useRef } from 'react';
import { Radio } from '@material-ui/core';

// A bullet per row, as on the Generate stepper, filled for the selected rows of a fe-core Searcher.
// The Searcher keeps its selection to itself; it passes it to rowHighlighted just before each row's
// cells are drawn, so the bullet reads it there. Spread `searcherProps` on the Searcher and wrap its
// headers and itemFormatters with `withBullet`.
export default function useSelectionBullet() {
  const selected = useRef(new Set());
  const bullet = (row) => (
    <Radio color="primary" size="small" checked={selected.current.has(row.id)} tabIndex={-1} />
  );
  return {
    withBullet: (headers, formatters) => [
      (...args) => ['', ...headers(...args)],
      (...args) => [bullet, ...formatters(...args)],
    ],
    searcherProps: {
      rowHighlighted: (selection) => {
        selected.current = new Set((selection || []).map((r) => r.id));
        return false;
      },
    },
  };
}
