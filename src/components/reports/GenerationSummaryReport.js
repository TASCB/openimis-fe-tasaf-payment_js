import React from 'react';

import { fetchGenerationSummary } from '../../actions';
import AreaSummaryReport from './AreaSummaryReport';

const COLUMNS = [
  { key: 'paylists' }, { key: 'households' }, { key: 'payees' },
  { key: 'generated', money: true }, { key: 'charges', money: true }, { key: 'net', money: true },
  { key: 'paid' }, { key: 'paidAmount', field: 'paid_amount', money: true },
  { key: 'pending' }, { key: 'unapplied' }, { key: 'withdrawn' },
];

function GenerationSummaryReport() {
  return (
    <AreaSummaryReport
      load={fetchGenerationSummary}
      columns={COLUMNS}
      heading="areaReport.summary.heading"
      csvName="payment-generation"
    />
  );
}

export default GenerationSummaryReport;
