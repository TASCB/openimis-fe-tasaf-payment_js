import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Button, Divider, Grid, IconButton, Paper, TextField, Tooltip, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import ReceiptIcon from '@material-ui/icons/Receipt';
import {
  ProgressOrError, SearcherPane, SelectInput, Table, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchPaymentListReport, fetchPaymentSlipRows } from '../../actions';
import PaaLocationFilter from '../PaaLocationFilter';
import exportTasafPaymentSlips from '../../utils/paymentSlips';
import AreaReportFilters, { EMPTY_AREA_FILTERS, areaFilterArgs, downloadCsv } from './AreaReportFilters';

const PAGE_SIZES = [25, 50, 100];
const SLIP_LIMIT = 2000;
const STATUSES = ['PENDING', 'PROCESSED', 'UNAPPLIED', 'WITHDRAWN'];

const useStyles = makeStyles((theme) => ({
  page: theme.page,
  paper: theme.paper.paper,
  item: theme.paper.item,
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' },
  note: { color: theme.palette.text.secondary, display: 'block', padding: theme.spacing(1, 2) },
  lines: { fontSize: '0.75rem', color: theme.palette.text.secondary, whiteSpace: 'nowrap' },
  tableWrap: { overflowX: 'auto' },
}));

const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function PaymentListReport({ initialFilters = EMPTY_AREA_FILTERS, location = null, onBack = null }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const empty = {
    ...initialFilters, place: null, status: null, search: '',
  };
  const [draft, setDraft] = useState(empty);
  const [applied, setApplied] = useState(empty);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const filters = areaFilterArgs(applied);
  const options = {
    locationUuid: location?.uuid || applied.place?.uuid || null,
    status: applied.status,
    search: applied.search,
  };
  const key = JSON.stringify([filters, options]);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    dispatch(fetchPaymentListReport(filters, { ...options, page, pageSize })).then((result) => {
      if (!live) return;
      if (!result || result.error) setError(formatMessage('areaReport.loadFailed'));
      else setData(result);
    });
    return () => { live = false; };
  }, [key, page, pageSize]);

  const apply = (next) => { setPage(0); setApplied(next); };
  const line = (side, entry) => `${side}${money(entry.amount)} ${formatMessage(`areaReport.line.${entry.key}`)}`;

  const exportCsv = async () => {
    setBusy(true);
    const result = await dispatch(fetchPaymentListReport(filters, { ...options, exportCsv: true }));
    setBusy(false);
    if (result?.csv !== undefined) downloadCsv(result.csv, 'payment-list.csv');
    else setError(formatMessage('areaReport.exportFailed'));
  };
  const slipName = (name) => `TASAF_Payment_Slips_${String(name || 'list').replace(/\W+/g, '_')}.pdf`;
  const printSlips = async () => {
    setBusy(true);
    const rows = await dispatch(fetchPaymentSlipRows(filters, options));
    setBusy(false);
    if (Array.isArray(rows) && rows.length) {
      exportTasafPaymentSlips(rows, slipName(location?.name));
    } else {
      setError(rows?.error && rows.error !== true ? rows.error : formatMessage('areaReport.slipsFailed'));
    }
  };

  const statusOptions = [
    { value: null, label: formatMessage('tooltip.any') },
    ...STATUSES.map((s) => ({ value: s, label: formatMessage(`areaReport.status.${s}`) })),
  ];
  const total = data?.total ?? 0;

  const headers = ['hhid', 'representative', 'area', 'fsp', 'account', 'status', 'itemised', 'amount', 'charge', 'net', 'slip']
    .map((c) => `areaReport.list.${c}`);
  const formatters = [
    (r) => r.hhid,
    (r) => r.representative,
    (r) => [r.village, r.ward, r.district].filter(Boolean).join(', '),
    (r) => r.fsp,
    (r) => r.account,
    (r) => formatMessage(`areaReport.status.${r.status}`),
    (r) => (
      <div className={classes.lines}>
        {r.payments.map((p) => <div key={p.key}>{line('+', p)}</div>)}
        {r.deductions.map((d) => <div key={d.key}>{line('−', d)}</div>)}
      </div>
    ),
    (r) => money(r.amount),
    (r) => money(r.charge),
    (r) => money(r.net),
    (r) => (r.status === 'WITHDRAWN' ? null : (
      <Tooltip title={formatMessage('areaReport.slip')}>
        <IconButton size="small" onClick={() => exportTasafPaymentSlips([r], slipName(r.hhid))}><ReceiptIcon /></IconButton>
      </Tooltip>
    )),
  ];
  const aligns = ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'right', 'right', 'right', 'right'];

  return (
    <div className={classes.page}>
      <SearcherPane
        module={MODULE_NAME}
        filterPane={(
          <Grid container>
            <AreaReportFilters value={draft} onChange={setDraft} itemClassName={classes.item} />
            {!location && (
              <PaaLocationFilter
                allowRegion
                value={draft.place}
                onChange={(place) => setDraft({ ...draft, place })}
                itemClassName={classes.item}
              />
            )}
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <SelectInput
                module={MODULE_NAME}
                label="areaReport.list.status"
                options={statusOptions}
                value={draft.status}
                onChange={(status) => setDraft({ ...draft, status })}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <TextField
                fullWidth
                label={formatMessage('areaReport.searchHhid')}
                value={draft.search}
                onChange={(e) => setDraft({ ...draft, search: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') apply({ ...draft }); }}
              />
            </Grid>
          </Grid>
        )}
        reset={() => { setDraft(empty); apply(empty); }}
        refresh={() => apply({ ...draft })}
      />

      <Paper className={classes.paper}>
        <Grid container alignItems="center" className={classes.paperHeader}>
          <Grid item xs={6} className={classes.paperHeaderTitle}>
            {location
              ? formatMessageWithValues('areaReport.list.headingIn', { name: location.name, count: total.toLocaleString() })
              : formatMessageWithValues('areaReport.list.heading', { count: total.toLocaleString() })}
          </Grid>
          <Grid item xs={6} className={classes.paperHeaderAction}>
            {onBack && <Button onClick={onBack}>{formatMessage('areaReport.back')}</Button>}
            <Button color="primary" onClick={exportCsv} disabled={busy || !total}>
              {formatMessage('report.export')}
            </Button>
            <Tooltip title={total > SLIP_LIMIT ? formatMessageWithValues('areaReport.slipsTooMany', { limit: SLIP_LIMIT }) : ''}>
              <span>
                <Button color="primary" onClick={() => printSlips()} disabled={busy || !total || total > SLIP_LIMIT}>
                  {formatMessage('areaReport.printSlips')}
                </Button>
              </span>
            </Tooltip>
          </Grid>
        </Grid>
        <Divider />
        {error && <Typography className={classes.note}>{error}</Typography>}
        <ProgressOrError progress={!data && !error} />
        {data && (
          <div className={classes.tableWrap}>
            <Table
              module={MODULE_NAME}
              headers={headers}
              itemFormatters={formatters}
              items={data.rows}
              aligns={aligns}
              withPagination
              count={total}
              page={page}
              pageSize={pageSize}
              rowsPerPageOptions={PAGE_SIZES}
              onChangePage={(_, p) => setPage(p)}
              onChangeRowsPerPage={(size) => { setPageSize(Number(size)); setPage(0); }}
            />
          </div>
        )}
        <Typography variant="caption" className={classes.note}>{formatMessage('areaReport.list.hint')}</Typography>
      </Paper>
    </div>
  );
}

export default PaymentListReport;
