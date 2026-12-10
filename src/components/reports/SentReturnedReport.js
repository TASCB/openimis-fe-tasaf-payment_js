import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Button, Divider, Grid, Paper, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  ProgressOrError, SearcherPane, Table, formatDateTimeFromISO, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchSentReturned } from '../../actions';
import AreaReportFilters, { EMPTY_AREA_FILTERS, areaFilterArgs, downloadCsv } from './AreaReportFilters';

const PAGE_SIZES = [25, 50, 100];
const TOTAL = '__total__';
const PAIRS = [
  { key: 'sent', count: 'sent', amount: 'sent_amount' },
  { key: 'paid', count: 'paid', amount: 'paid_amount' },
  { key: 'returned', count: 'returned', amount: 'returned_amount' },
  { key: 'notReported', count: 'not_reported', amount: 'not_reported_amount' },
];

const useStyles = makeStyles((theme) => ({
  paper: theme.paper.paper,
  item: theme.paper.item,
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' },
  note: { color: theme.palette.text.secondary, display: 'block', padding: theme.spacing(1, 2) },
  tableWrap: { overflowX: 'auto' },
  total: { fontWeight: 600 },
  differs: { color: theme.palette.error.main, fontWeight: 600 },
}));

const int = (v) => (v ?? 0).toLocaleString();
const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function SentReturnedReport() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [draft, setDraft] = useState(EMPTY_AREA_FILTERS);
  const [applied, setApplied] = useState(EMPTY_AREA_FILTERS);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [repliesPage, setRepliesPage] = useState(0);
  const [repliesPageSize, setRepliesPageSize] = useState(PAGE_SIZES[0]);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const filters = areaFilterArgs(applied);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    dispatch(fetchSentReturned(filters, {
      page, pageSize, repliesPage, repliesPageSize,
    })).then((result) => {
      if (!live) return;
      if (!result || result.error) setError(formatMessage('areaReport.loadFailed'));
      else setData(result);
    });
    return () => { live = false; };
  }, [JSON.stringify(filters), page, pageSize, repliesPage, repliesPageSize]);

  const exportCsv = async (part) => {
    setBusy(true);
    const result = await dispatch(fetchSentReturned(filters, { exportPart: part }));
    setBusy(false);
    if (result?.csv !== undefined) downloadCsv(result.csv, `muse-${part}.csv`);
    else setError(formatMessage('areaReport.exportFailed'));
  };

  const rows = data?.rows ?? [];
  const totals = data?.totals;
  const items = totals ? [...rows, { ...totals, uuid: TOTAL }] : rows;
  const isTotal = (row) => row.uuid === TOTAL;
  const bold = (row, text) => (isTotal(row) ? <span className={classes.total}>{text}</span> : text);
  const matches = (row) => {
    if (isTotal(row) || row.matches === null || row.matches === undefined) return '';
    if (row.matches) return formatMessage('sentReturned.matches.yes');
    return <span className={classes.differs}>{formatMessage('sentReturned.matches.no')}</span>;
  };

  const headers = [
    'sentReturned.col.paylist', 'sentReturned.col.payroll', 'sentReturned.col.status',
    ...PAIRS.flatMap(({ key }) => [`sentReturned.col.${key}`, `sentReturned.col.${key}Amount`]),
    'sentReturned.col.messageCount', 'sentReturned.col.messageAmount', 'sentReturned.col.matches',
  ];
  const formatters = [
    (row) => (isTotal(row) ? <span className={classes.total}>{formatMessage('sentReturned.totalAll')}</span> : row.paylist),
    (row) => row.payroll,
    (row) => (isTotal(row) ? '' : formatMessage(`paylist.status.${row.status}`)),
    ...PAIRS.flatMap(({ count, amount }) => [
      (row) => bold(row, int(row[count])),
      (row) => bold(row, money(row[amount])),
    ]),
    (row) => (isTotal(row) || row.message_count === null ? '' : int(row.message_count)),
    (row) => (isTotal(row) || row.message_amount === null ? '' : money(row.message_amount)),
    matches,
  ];
  const aligns = ['left', 'left', 'left', ...PAIRS.flatMap(() => ['right', 'right']), 'right', 'right', 'left'];

  const replies = data?.replies;
  const replyHeaders = ['received', 'kind', 'endToEndId', 'museStatus', 'paylist', 'reason']
    .map((c) => `sentReturned.reply.${c}`);
  const replyFormatters = [
    (row) => formatDateTimeFromISO(modulesManager, null, row.received) || '-',
    (row) => formatMessage(`sentReturned.kind.${row.kind}`),
    (row) => row.end_to_end_id || '-',
    (row) => row.muse_status || row.type,
    (row) => row.paylist || '-',
    (row) => row.reason,
  ];

  return (
    <div>
      <SearcherPane
        module={MODULE_NAME}
        filterPane={<AreaReportFilters value={draft} onChange={setDraft} itemClassName={classes.item} />}
        reset={() => { setPage(0); setRepliesPage(0); setDraft(EMPTY_AREA_FILTERS); setApplied(EMPTY_AREA_FILTERS); }}
        refresh={() => { setPage(0); setRepliesPage(0); setApplied({ ...draft }); }}
      />

      <Paper className={classes.paper}>
        <Grid container alignItems="center" className={classes.paperHeader}>
          <Grid item xs={8} className={classes.paperHeaderTitle}>
            {formatMessageWithValues('sentReturned.heading', { count: totals?.paylists ?? 0 })}
          </Grid>
          <Grid item xs={4} className={classes.paperHeaderAction}>
            <Button color="primary" onClick={() => exportCsv('paylists')} disabled={busy || !rows.length}>
              {formatMessage('report.export')}
            </Button>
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
              items={items}
              aligns={aligns}
              withPagination
              count={totals?.paylists ?? 0}
              page={page}
              pageSize={pageSize}
              rowsPerPageOptions={PAGE_SIZES}
              onChangePage={(_, p) => setPage(p)}
              onChangeRowsPerPage={(size) => { setPageSize(Number(size)); setPage(0); }}
            />
          </div>
        )}
        {totals?.mismatched > 0 && (
          <Typography variant="caption" className={`${classes.note} ${classes.differs}`}>
            {formatMessageWithValues('sentReturned.mismatched', { count: totals.mismatched })}
          </Typography>
        )}
        <Typography variant="caption" className={classes.note}>{formatMessage('sentReturned.hint')}</Typography>
      </Paper>

      {replies?.visible && (
        <Paper className={classes.paper}>
          <Grid container alignItems="center" className={classes.paperHeader}>
            <Grid item xs={8} className={classes.paperHeaderTitle}>
              {formatMessageWithValues('sentReturned.replies.heading', {
                count: replies.total, noMatch: replies.no_match,
              })}
            </Grid>
            <Grid item xs={4} className={classes.paperHeaderAction}>
              <Button color="primary" onClick={() => exportCsv('replies')} disabled={busy || !replies.total}>
                {formatMessage('report.export')}
              </Button>
            </Grid>
          </Grid>
          <Divider />
          <div className={classes.tableWrap}>
            <Table
              module={MODULE_NAME}
              headers={replyHeaders}
              itemFormatters={replyFormatters}
              items={replies.rows}
              withPagination
              count={replies.total}
              page={repliesPage}
              pageSize={repliesPageSize}
              rowsPerPageOptions={PAGE_SIZES}
              onChangePage={(_, p) => setRepliesPage(p)}
              onChangeRowsPerPage={(size) => { setRepliesPageSize(Number(size)); setRepliesPage(0); }}
            />
          </div>
          <Typography variant="caption" className={classes.note}>
            {formatMessage('sentReturned.replies.hint')}
          </Typography>
        </Paper>
      )}
    </div>
  );
}

export default SentReturnedReport;
