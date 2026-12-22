import React, { useEffect, useState } from 'react';
import {
  Button, CircularProgress, Grid, MenuItem, Paper, TextField, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { Table, useGraphqlQuery, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import PreAuditHousehold from './PreAuditHousehold';
import { cycleUuid } from './cycleUuid';
import {
  cardStyles, int, parseJson, useDebounced,
} from './helpers';
import useSendToPct from './useSendToPct';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'SUPERSEDED'];
const PAGE_SIZES = [20, 50, 100];
const day = (iso) => (iso ? iso.slice(0, 10) : '-');

const useStyles = makeStyles((theme) => ({
  ...cardStyles(theme),
  clickable: { cursor: 'pointer' },
  chosen: { outline: `2px solid ${theme.palette.primary.main}` },
}));

function PreAuditDataUpdates({ paymentWindow, locationId }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const t = (key) => formatMessage(`preAudit.dataUpdates.${key}`);
  const uuid = cycleUuid(paymentWindow);
  const send = useSendToPct(uuid, (row) => ({
    kind: 'DATA_UPDATE',
    key: row.hhid,
    detail: {
      update_type: row.update_type, status: row.status, review_stage: row.review_stage,
      submitted_at: row.submitted_at,
    },
    households: [{ group_id: row.group_id, hhid: row.hhid }],
  }), (row) => row.id);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const searchTerm = useDebounced(search);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [household, setHousehold] = useState(null);
  useEffect(() => setPage(0), [locationId]);

  const { isLoading, data, error } = useGraphqlQuery(
    `query ($id: UUID!, $loc: Int, $status: String, $search: String, $offset: Int, $limit: Int) {
      preAuditDataUpdates(paymentCycleId: $id, locationId: $loc, status: $status, search: $search, offset: $offset,
        limit: $limit)
    }`,
    {
      id: uuid, loc: locationId || null, status: status || null, search: searchTerm || null,
      offset: page * pageSize, limit: pageSize,
    },
    { skip: !uuid, keepStale: true },
  );

  if (!uuid) return <Typography>{formatMessage('preAudit.overview.chooseWindow')}</Typography>;
  if (error) return <Typography color="error">{t('error')}</Typography>;
  const report = parseJson(data?.preAuditDataUpdates);
  if (!report) return <CircularProgress />;

  const stage = (row) => (row.status === 'PENDING' && row.review_stage ? ` · ${t(`stage.${row.review_stage}`)}` : '');
  const [headers, formatters] = send.withSelection([
    t('col.hhid'), t('col.type'), t('col.status'), t('col.submitted'), t('col.by'), t('col.resolved'),
  ], [
    (row) => (
      <Button
        size="small"
        color="primary"
        className={classes.link}
        onClick={(e) => { e.stopPropagation(); setHousehold(row.group_id); }}
      >
        {row.hhid || '-'}
      </Button>
    ),
    (row) => t(`type.${row.update_type}`),
    (row) => `${t(`status.${row.status}`)}${stage(row)}`,
    (row) => day(row.submitted_at),
    (row) => row.submitted_by || '-',
    (row) => day(row.resolved_at),
  ]);

  return (
    <>
      <Grid container spacing={2}>
        {STATUSES.map((s) => (
          <Grid item xs={12} sm key={s}>
            <Paper
              elevation={3}
              className={`${classes.card} ${classes.clickable} ${status === s ? classes.chosen : ''}`}
              onClick={() => { setStatus(status === s ? '' : s); setPage(0); }}
            >
              <Typography variant="h6" gutterBottom className={classes.cardLabel}>{t(`status.${s}`)}</Typography>
              <Typography variant="h5">{int(report.counts?.[s])}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <div className={classes.band}>
        <Typography variant="h6">
          {formatMessageWithValues('preAudit.dataUpdates.title', {
            count: int(report.total), households: int(report.households),
          })}
        </Typography>
      </div>
      <Grid container spacing={2} className={classes.filters}>
        <Grid item xs={12} sm={3}>
          <TextField select fullWidth label={t('filter.status')} value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(0); }}
          >
            <MenuItem value="">{t('filter.all')}</MenuItem>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{t(`status.${s}`)}</MenuItem>)}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField fullWidth label={t('filter.search')} value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </Grid>
        <Grid item>{send.bar}</Grid>
        {isLoading && <Grid item><CircularProgress size={24} /></Grid>}
      </Grid>
      <Paper>
        <Table
          module={MODULE_NAME}
          headers={headers}
          itemFormatters={formatters}
          items={report.rows || []}
          withPagination
          page={page}
          pageSize={pageSize}
          count={report.total || 0}
          rowsPerPageOptions={PAGE_SIZES}
          onChangePage={(e, p) => setPage(p)}
          onChangeRowsPerPage={(size) => { setPageSize(size); setPage(0); }}
          onDoubleClick={(row) => setHousehold(row.group_id)}
          {...send.tableProps}
        />
      </Paper>
      <Typography variant="caption" className={classes.note}>{t('scope')}</Typography>
      {household && (
        <PreAuditHousehold paymentWindow={paymentWindow} groupId={household} onClose={() => setHousehold(null)} />
      )}
      {send.dialog}
    </>
  );
}

export default PreAuditDataUpdates;
