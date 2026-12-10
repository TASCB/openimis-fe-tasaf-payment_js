import React from 'react';

import { fetchReconciliationByArea } from '../../actions';
import AreaSummaryReport from './AreaSummaryReport';

const COLUMNS = [
  { key: 'sent' }, { key: 'sentAmount', field: 'sent_amount', money: true },
  { key: 'paid' }, { key: 'paidAmount', field: 'paid_amount', money: true },
  { key: 'returned' }, { key: 'returnedAmount', field: 'returned_amount', money: true },
  { key: 'repaid' }, { key: 'museWithdrawn', field: 'muse_withdrawn' }, { key: 'lapsed' }, { key: 'held' },
  { key: 'unexplained' },
  { key: 'notReported', field: 'not_reported' }, { key: 'notReportedAmount', field: 'not_reported_amount', money: true },
];

function ReconciliationByAreaReport() {
  return (
    <AreaSummaryReport
      load={fetchReconciliationByArea}
      columns={COLUMNS}
      heading="areaReport.reconcile.heading"
      csvName="payment-reconciliation"
    />
  );
}

export default ReconciliationByAreaReport;
