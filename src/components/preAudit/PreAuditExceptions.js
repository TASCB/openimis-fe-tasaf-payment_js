import React, { useEffect, useState } from 'react';
import {
  Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Link, MenuItem, Paper,
  TextField, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import {
  Table, useGraphqlQuery, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import PreAuditHousehold from './PreAuditHousehold';
import { cycleUuid } from './cycleUuid';
import {
  cardStyles, int, parseJson, useDebounced,
} from './helpers';
import {
  FindingActionDialog, FindingStatus, OPEN_STATUSES, attachmentUrl, bullet, useFindingRights,
} from './findingsKit';

const STATUSES = ['WITH_PCT', 'CORRECTED', 'SENT_BACK', 'ACCEPTED', 'EXCLUDED'];
const KINDS = ['OVERPAID', 'UNDERPAID', 'DATA_ERROR', 'SAME_HOUSEHOLD', 'SAME_ACCOUNT', 'SAME_PERSON', 'DATA_UPDATE'];
const PAGE_SIZES = [20, 50, 100];
const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '-');

const useStyles = makeStyles((theme) => ({
  ...cardStyles(theme),
  clickable: { cursor: 'pointer' },
  chosen: { outline: `2px solid ${theme.palette.primary.main}` },
  actions: { display: 'flex', gap: theme.spacing(1), flexWrap: 'wrap' },
  step: { padding: theme.spacing(1, 0) },
  muted: { color: theme.palette.text.secondary },
}));

function stepsFor(statuses, { canSend, canAnswer }) {
  if (!statuses.length) return [];
  const all = (ok) => statuses.every((s) => ok.includes(s));
  return [
    canAnswer && all(['WITH_PCT', 'SENT_BACK']) && 'CORRECTED',
    canSend && all(['CORRECTED']) && 'ACCEPTED',
    canSend && all(['CORRECTED']) && 'SENT_BACK',
    canSend && all(OPEN_STATUSES) && 'EXCLUDED',
  ].filter(Boolean);
}

function FindingDialog({
  id, rights, onClose, onAction, onHousehold,
}) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const t = (key) => formatMessage(`preAudit.finding.${key}`);
  const { data } = useGraphqlQuery('query ($id: UUID!) { preAuditFinding(id: $id) }', { id });
  const finding = parseJson(data?.preAuditFinding);
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {finding ? `${formatMessage(`preAudit.finding.kind.${finding.kind}`)}: ${finding.key}` : t('loading')}
      </DialogTitle>
      <DialogContent>
        {!finding ? <CircularProgress /> : (
          <>
            <FindingStatus status={finding.status} />
            <Typography variant="subtitle2" style={{ marginTop: 16 }}>{t('households')}</Typography>
            <div className={classes.actions}>
              {finding.households.map((h) => (
                <Button key={h.group_id} size="small" color="primary" className={classes.link}
                  onClick={() => onHousehold(h.group_id)}
                >
                  {h.hhid || h.group_id}
                </Button>
              ))}
            </div>
            <Typography variant="subtitle2" style={{ marginTop: 16 }}>{t('history')}</Typography>
            {finding.messages.map((m, i) => (
              <div key={`${m.at}-${i}`} className={classes.step}>
                <Typography variant="body2">
                  <b>{t(`step.${m.action}`)}</b>
                  <span className={classes.muted}>{` · ${m.by} · ${when(m.at)}`}</span>
                </Typography>
                {m.note && <Typography variant="body2">{m.note}</Typography>}
                {m.attachments.map((a) => (
                  <Typography key={a.id} variant="body2">
                    <Link href={attachmentUrl(a.id)} target="_blank" rel="noopener">{a.name}</Link>
                  </Typography>
                ))}
                {i < finding.messages.length - 1 && <Divider style={{ marginTop: 8 }} />}
              </div>
            ))}
          </>
        )}
      </DialogContent>
      <DialogActions>
        {finding && stepsFor([finding.status], rights).map((step) => (
          <Button key={step} color="primary" onClick={() => onAction(step, [finding])}>
            {t(`action.${step}.button`)}
          </Button>
        ))}
        <Button onClick={onClose}>{t('close')}</Button>
      </DialogActions>
    </Dialog>
  );
}

function PreAuditExceptions({ paymentWindow, initialStatus }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const t = (key) => formatMessage(`preAudit.finding.${key}`);
  const rights = useFindingRights();
  const uuid = cycleUuid(paymentWindow);
  const [status, setStatus] = useState(initialStatus || '');
  const [kind, setKind] = useState('');
  const [search, setSearch] = useState('');
  const searchTerm = useDebounced(search);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [nonce, setNonce] = useState(0);
  const [selected, setSelected] = useState([]);
  const [clearAll, setClearAll] = useState(0);
  const [opened, setOpened] = useState(null);
  const [acting, setActing] = useState(null);
  const [household, setHousehold] = useState(null);
  useEffect(() => { setSelected([]); setClearAll((n) => n + 1); }, [status, kind, searchTerm, page, pageSize, nonce]);

  const { isLoading, data, error } = useGraphqlQuery(
    `query ($id: UUID!, $status: String, $kind: String, $search: String, $offset: Int, $limit: Int) {
      preAuditFindings(paymentCycleId: $id, status: $status, kind: $kind, search: $search, offset: $offset,
        limit: $limit)
    } # ${nonce}`,
    {
      id: uuid, status: status || null, kind: kind || null, search: searchTerm || null,
      offset: page * pageSize, limit: pageSize,
    },
    { skip: !uuid, keepStale: true },
  );

  if (!uuid) return <Typography>{formatMessage('preAudit.overview.chooseWindow')}</Typography>;
  if (error) return <Typography color="error">{t('error')}</Typography>;
  const report = parseJson(data?.preAuditFindings);
  if (!report) return <CircularProgress />;

  const ids = new Set(selected.map((r) => r.id));
  const steps = stepsFor(selected.map((r) => r.status), rights);
  const done = (changed) => {
    setActing(null);
    if (changed) { setOpened(null); setNonce((n) => n + 1); }
  };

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
              <Typography variant="h6" gutterBottom className={classes.cardLabel}>
                {t(`status.${s}`)}
              </Typography>
              <Typography variant="h5">{int(report.counts?.[s])}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} className={classes.filters}>
        <Grid item xs={12} sm={3}>
          <TextField select fullWidth label={t('filter.status')} value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(0); }}
          >
            <MenuItem value="">{t('filter.all')}</MenuItem>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{t(`status.${s}`)}</MenuItem>)}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={3}>
          <TextField select fullWidth label={t('filter.kind')} value={kind}
            onChange={(e) => { setKind(e.target.value); setPage(0); }}
          >
            <MenuItem value="">{t('filter.all')}</MenuItem>
            {KINDS.map((k) => <MenuItem key={k} value={k}>{t(`kind.${k}`)}</MenuItem>)}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={3}>
          <TextField fullWidth label={t('filter.search')} value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </Grid>
        {isLoading && <Grid item><CircularProgress size={24} /></Grid>}
      </Grid>

      {(rights.canSend || rights.canAnswer) && (
        <div className={classes.actions} style={{ marginBottom: 8 }}>
          <Typography variant="body2" className={classes.muted}>
            {selected.length ? formatMessageWithValues('preAudit.finding.selected', { count: selected.length })
              : t('selectHint')}
          </Typography>
          {steps.map((step) => (
            <Button key={step} size="small" variant="contained" color="primary"
              onClick={() => setActing({ step, rows: selected })}
            >
              {t(`action.${step}.button`)}
            </Button>
          ))}
        </div>
      )}

      <Paper>
        <Table
          module={MODULE_NAME}
          headers={['', t('col.kind'), t('col.key'), t('col.households'), t('col.state'), t('col.sent'),
            t('col.last'), t('col.files'), '']}
          itemFormatters={[
            bullet((row) => ids.has(row.id)),
            (row) => t(`kind.${row.kind}`),
            (row) => row.key,
            (row) => row.households.map((h) => h.hhid).filter(Boolean).join(', ') || int(row.households.length),
            (row) => <FindingStatus status={row.status} />,
            (row) => when(row.sent_at),
            (row) => (row.last_action ? `${t(`step.${row.last_action}`)} · ${row.last_by} · ${when(row.last_at)}` : '-'),
            (row) => int(row.files),
            (row) => (
              <Button size="small" color="primary" onClick={(e) => { e.stopPropagation(); setOpened(row.id); }}>
                {t('view')}
              </Button>
            ),
          ]}
          items={report.rows || []}
          itemIdentifier={(row) => row.id}
          withSelection={(rights.canSend || rights.canAnswer) ? 'multiple' : null}
          onChangeSelection={setSelected}
          clearAll={clearAll}
          withPagination
          page={page}
          pageSize={pageSize}
          count={report.total || 0}
          rowsPerPageOptions={PAGE_SIZES}
          onChangePage={(e, p) => setPage(p)}
          onChangeRowsPerPage={(size) => { setPageSize(size); setPage(0); }}
          onDoubleClick={(row) => setOpened(row.id)}
        />
      </Paper>
      <Typography variant="caption" className={classes.note}>{t('scope')}</Typography>

      {opened && (
        <FindingDialog
          id={opened}
          rights={rights}
          onClose={() => setOpened(null)}
          onAction={(step, rows) => setActing({ step, rows })}
          onHousehold={setHousehold}
        />
      )}
      {acting && (
        <FindingActionDialog
          action={acting.step}
          count={acting.rows.length}
          fields={{ finding_ids: acting.rows.map((r) => r.id) }}
          onClose={done}
        />
      )}
      {household && (
        <PreAuditHousehold paymentWindow={paymentWindow} groupId={household} onClose={() => setHousehold(null)} />
      )}
    </>
  );
}

export default PreAuditExceptions;
