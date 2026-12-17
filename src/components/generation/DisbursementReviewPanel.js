import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button, Divider, Grid, Paper, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import GetAppIcon from '@material-ui/icons/GetApp';
import {
  ProgressOrError, downloadExport, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { exportDisbursement, fetchDisbursementReport } from '../../actions';
import GenerationChannelTable from './GenerationChannelTable';

const DISBURSEMENT_MODEL = 'tasaf_payment.disbursement';
const isDisbursement = (request) => request?.entityModel === DISBURSEMENT_MODEL && !!request?.objectId;
// The flow's last step: approving it releases the batches (be tasaf_payment RELEASE_STEP).
const atRelease = (request) => request?.status === 'PENDING' && (request?.steps || []).some(
  (s) => s.order === request.currentStepOrder && s.code === 'RELEASE',
);

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: 0, marginBottom: theme.spacing(2) },
  fill: { height: '100%', marginBottom: 0 },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' },
  body: { padding: theme.spacing(1, 2) },
  label: { color: theme.palette.text.secondary, fontSize: '0.8125rem' },
  tables: { '& > *': { margin: theme.spacing(0, 0, 2) } },
}));

const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function useReport(request) {
  const report = useSelector((s) => s.tasafPayment?.disbursementReport);
  const fetching = useSelector((s) => s.tasafPayment?.fetchingDisbursementReport);
  const error = useSelector((s) => s.tasafPayment?.errorDisbursementReport);
  const current = report && report.id === request?.objectId ? report : null;
  return { report: current, fetching, error };
}

export function DisbursementSummaryCard({ request, fill = false }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const { report, fetching, error } = useReport(request);
  const [exporting, setExporting] = useState(false);
  const show = isDisbursement(request);

  useEffect(() => {
    if (show) dispatch(fetchDisbursementReport(request.objectId));
  }, [show, request?.objectId]);

  if (!show) return null;

  const download = async () => {
    setExporting(true);
    const r = await dispatch(exportDisbursement(request.objectId));
    setExporting(false);
    const name = r?.payload?.data?.disbursementExport;
    if (name) dispatch(downloadExport(name, `${report?.code || 'disbursement'}.csv`, 'csv'));
  };

  const channels = report?.channels || [];
  const total = (field) => channels.reduce((n, c) => n + (c.totals?.[field] || 0), 0);
  const facts = report ? [
    ['disbursement.review.code', report.code],
    ['disbursement.review.payroll', report.payroll],
    ['disbursement.review.window', report.payment_window],
    ['disbursement.review.paylists', report.paylists],
    ['disbursement.review.payees', total('items').toLocaleString()],
    ['disbursement.review.totalPaid', `TZS ${money(total('total_paid'))}`],
  ] : [];

  return (
    <Paper className={`${classes.paper} ${fill ? classes.fill : ''}`}>
      <Grid container alignItems="center" className={classes.paperHeader}>
        <Grid item xs={8} className={classes.paperHeaderTitle}>{formatMessage('disbursement.review.title')}</Grid>
        <Grid item xs={4} className={classes.paperHeaderAction}>
          <Button color="primary" startIcon={<GetAppIcon />} disabled={!channels.length || exporting} onClick={download}>
            {formatMessage('disbursement.review.download')}
          </Button>
        </Grid>
      </Grid>
      <Divider />
      <div className={classes.body}>
        <ProgressOrError progress={fetching} error={error ? formatMessage('disbursement.review.failed') : null} />
        {!fetching && !error && !report && (
          <Typography variant="body2" color="textSecondary">{formatMessage('disbursement.review.missing')}</Typography>
        )}
        {!!report && atRelease(request) && (
          <Typography variant="body2" paragraph>{formatMessage('disbursement.review.releaseNote')}</Typography>
        )}
        {!!report && (
          <Grid container spacing={2}>
            {facts.map(([label, value]) => (
              <Grid item xs={6} sm={4} key={label}>
                <Typography className={classes.label}>{formatMessage(label)}</Typography>
                <Typography variant="body2">{value ?? '-'}</Typography>
              </Grid>
            ))}
          </Grid>
        )}
      </div>
    </Paper>
  );
}
DisbursementSummaryCard.matches = isDisbursement;

export function DisbursementTables({ request }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const { report } = useReport(request);
  if (!isDisbursement(request) || !report) return null;
  const channels = report.channels || [];
  return (
    <div className={classes.tables}>
      {channels.map((c) => <GenerationChannelTable key={c.batch_type} channel={c} />)}
      {!channels.length && (
        <Typography variant="body2" color="textSecondary">
          {formatMessageWithValues('disbursement.review.empty', { code: report.code })}
        </Typography>
      )}
    </div>
  );
}
DisbursementTables.matches = isDisbursement;
