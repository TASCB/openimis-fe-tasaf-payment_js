import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import { Button, Divider, Grid, Paper, Typography } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  formatDateTimeFromISO, ProgressOrError, PublishedComponent, SearcherPane, Table, TextInput, useModulesManager,
  useTranslations,
} from '@openimis/fe-core';
import { toDisplayTime } from '@openimis/fe-tasaf_common';

import { MODULE_NAME } from '../../constants';
import { fetchAuditReport } from '../../actions';

const PAGE_SIZES = [25, 50, 100];
const EMPTY = { dateFrom: '', dateTo: '', search: '' };
const TIME_COLUMNS = ['at', 'generated'];
const CODED_COLUMNS = ['status', 'decision', 'event', 'change', 'state', 'request_status'];

const useStyles = makeStyles((theme) => ({
  paper: theme.paper.paper,
  item: theme.paper.item,
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' },
  help: { color: theme.palette.grey[600], fontSize: '0.8125rem', padding: theme.spacing(1, 2) },
}));

const csvName = (kind) => `audit-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;

function download(text, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function AuditReport({ kind }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    dispatch(fetchAuditReport(kind, { ...applied, page, pageSize })).then((result) => {
      if (!live) return;
      if (!result) setError(formatMessage('auditReport.loadFailed'));
      setData(result);
    });
    return () => { live = false; };
  }, [kind, applied, page, pageSize]);

  const value = (column) => (row) => {
    const v = row[column];
    if (v === null || v === undefined || v === '') return '';
    if (TIME_COLUMNS.includes(column)) return formatDateTimeFromISO(modulesManager, null, toDisplayTime(v));
    if (column === 'amount') return Number(v).toLocaleString();
    if (typeof v === 'boolean') return formatMessage(v ? 'auditReport.yes' : 'auditReport.no');
    if (CODED_COLUMNS.includes(column)) {
      return intl.formatMessage({ id: `${MODULE_NAME}.auditReport.value.${v}`, defaultMessage: String(v) });
    }
    return String(v);
  };

  const exportCsv = async () => {
    setExporting(true);
    const result = await dispatch(fetchAuditReport(kind, { ...applied, exportCsv: true }));
    setExporting(false);
    if (result?.csv !== undefined) download(result.csv, csvName(kind));
    else setError(formatMessage('auditReport.exportFailed'));
  };

  const setDate = (key) => (value) => setFilters({ ...filters, [key]: value || '' });
  const apply = () => { setPage(0); setApplied({ ...filters }); };
  const reset = () => { setFilters(EMPTY); setPage(0); setApplied(EMPTY); };

  return (
    <>
      <SearcherPane
        module={MODULE_NAME}
        filterPane={(
          <Grid container>
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <PublishedComponent
                pubRef="core.DatePicker"
                module={MODULE_NAME}
                label="auditReport.dateFrom"
                value={filters.dateFrom || null}
                {...(filters.dateTo ? { maxDate: filters.dateTo } : {})}
                onChange={setDate('dateFrom')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <PublishedComponent
                pubRef="core.DatePicker"
                module={MODULE_NAME}
                label="auditReport.dateTo"
                value={filters.dateTo || null}
                {...(filters.dateFrom ? { minDate: filters.dateFrom } : {})}
                onChange={setDate('dateTo')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <TextInput
                module={MODULE_NAME}
                label="auditReport.search"
                value={filters.search}
                onChange={(search) => setFilters({ ...filters, search: search || '' })}
              />
            </Grid>
          </Grid>
        )}
        reset={reset}
        refresh={apply}
      />
      <Paper className={classes.paper}>
        <Grid container alignItems="center" className={classes.paperHeader}>
          <Grid item xs={8} className={classes.paperHeaderTitle}>
            {formatMessageWithValues('auditReport.heading', {
              title: formatMessage(`auditReport.${kind}`), count: data ? data.total.toLocaleString() : '…',
            })}
          </Grid>
          <Grid item xs={4} className={classes.paperHeaderAction}>
            <Button color="primary" onClick={exportCsv} disabled={exporting || !data?.total}>
              {formatMessage('auditReport.export')}
            </Button>
          </Grid>
        </Grid>
        <Divider />
        <Typography className={classes.help}>{formatMessage(`auditReport.${kind}.help`)}</Typography>
        {error && <Typography className={classes.help}>{error}</Typography>}
        <ProgressOrError progress={!data && !error} />
        {data && (
          <Table
            module={MODULE_NAME}
            headers={data.columns.map((c) => `auditReport.col.${c}`)}
            itemFormatters={data.columns.map(value)}
            items={data.rows}
            withPagination
            count={data.total}
            page={page}
            pageSize={pageSize}
            rowsPerPageOptions={PAGE_SIZES}
            onChangePage={(_, p) => setPage(p)}
            onChangeRowsPerPage={(size) => { setPageSize(Number(size)); setPage(0); }}
          />
        )}
      </Paper>
    </>
  );
}

const report = (kind) => function AuditReportOf() { return <AuditReport kind={kind} />; };

export const AUDIT_REPORTS = ['auditTrail', 'approvals', 'closure', 'outstanding', 'accountChanges', 'rightsRoles']
  .map((kind) => ({ key: kind, label: `auditReport.${kind}`, component: report(kind) }));

export default AuditReport;
