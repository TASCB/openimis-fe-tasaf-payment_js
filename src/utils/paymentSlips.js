import { exportPaymentSlipsPdf } from '@openimis/fe-payroll';

import { DEDUCTION_LABELS, PAYMENT_LABELS } from './paylistPdf';

const sum = (lines) => lines.reduce((total, line) => total + (Number(line.amount) || 0), 0);
const slipDate = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');

function slipPayload(row) {
  const left = (row.payments || []).map((p) => ({ label: PAYMENT_LABELS[p.key] || p.key, amount: p.amount, group: 'left' }));
  const right = (row.deductions || []).map((d) => ({
    label: DEDUCTION_LABELS[d.key] || d.key, amount: d.amount, group: 'right',
  }));
  const area = [
    { label: 'Halmashauri', value: row.district || '-' },
    { label: 'Kata', value: row.ward || '-' },
    { label: 'Kijiji / Mtaa', value: row.village || '-' },
    { label: 'Kipindi cha malipo', value: [slipDate(row.periodStart), slipDate(row.periodEnd)].filter(Boolean).join(' - ') || '-' },
    { label: 'Njia ya malipo', value: row.fsp || '-' },
  ];
  if (row.account) area.push({ label: 'Akaunti / Simu', value: row.account });
  return {
    security: { enabled: true },
    payCode: row.payCode || row.hhid || '-',
    payee: { name: row.representative || '-', idNumber: row.hhid || '-' },
    area,
    breakdown: [...left, ...right],
    totals: { leftAmount: sum(left), rightAmount: sum(right), totalAmount: row.amount },
  };
}

export default function exportTasafPaymentSlips(rows, fileName) {
  return exportPaymentSlipsPdf(rows.map(slipPayload), { fileName, security: { enabled: true } });
}
