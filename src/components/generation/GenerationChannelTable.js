import React from 'react';
import { Divider, Grid, Paper } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { Table, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: theme.spacing(2, 0) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  tableWrap: { overflowX: 'auto' },
  totalCell: { fontWeight: 600 },
}));

const TOTAL_KEY = '__total__';
const int = (v) => (v ?? 0).toLocaleString();
const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

const COLUMNS = [
  ['report.col.households', 'households', int],
  ['report.col.withdrawalCharges', 'withdrawal_charges', money],
  ['report.col.pctPayment', 'pct_payment', money],
  ['report.col.childGrant', 'child_grant', money],
  ['report.col.disabilityGrant', 'disability_grant', money],
  ['report.col.pwpPayment', 'pwp_payment', money],
  ['report.col.eiPayment', 'ei_payment', money],
  ['report.col.hasChild', 'has_child', int],
  ['report.col.primaryStudent', 'primary_student', int],
  ['report.col.secondaryStudent', 'secondary_student', int],
  ['report.col.totalPaid', 'total_paid', money],
  // What leaves the account: paid to households plus withdrawal charges.
  ['generation.col.totalSent', (row) => (Number(row.total_paid) || 0) + (Number(row.withdrawal_charges) || 0), money],
];
const value = (row, field) => (typeof field === 'function' ? field(row) : row[field]);

function GenerationChannelTable({ channel }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);

  const items = [...channel.rows, { ...channel.totals, epayment_code: TOTAL_KEY }];
  const isTotal = (row) => row.epayment_code === TOTAL_KEY;
  const cell = (row, text) => (isTotal(row) ? <span className={classes.totalCell}>{text}</span> : text);

  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.paperHeaderTitle}>
          {formatMessageWithValues('generation.channel.heading', {
            channel: formatMessage(`paylist.batchType.${channel.batch_type}`),
            count: channel.included,
            fsps: channel.rows.length,
          })}
        </Grid>
      </Grid>
      <Divider />
      <div className={classes.tableWrap}>
        <Table
          module={MODULE_NAME}
          headers={[formatMessage('report.col.epaymentCode'), ...COLUMNS.map(([label]) => formatMessage(label))]}
          itemFormatters={[
            (row) => cell(row, isTotal(row) ? formatMessage('report.total') : row.epayment_code),
            ...COLUMNS.map(([, field, fmt]) => (row) => cell(row, fmt(value(row, field)))),
          ]}
          items={items}
          aligns={['left', ...COLUMNS.map(() => 'right')]}
          withPagination={false}
        />
      </div>
    </Paper>
  );
}

export default GenerationChannelTable;
