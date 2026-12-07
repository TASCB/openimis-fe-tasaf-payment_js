import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Link, Paper, TextField, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  formatDateTimeFromISO, ProgressOrError, Table, useModulesManager, useTranslations,
} from '@openimis/fe-core';
import { toDisplayTime } from '@openimis/fe-tasaf_common';

import { MODULE_NAME, RIGHT_CLOSURE_REQUEST } from '../constants';
import { fetchCycleClosure, fetchCycleClosures, runCycleClosureAction } from '../actions';
import { mutationErrorText } from '../utils/errors';

const MUTATION_SUCCESS = 2;

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: theme.spacing(0, 0, 4) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  help: { color: theme.palette.grey[600], fontSize: '0.8125rem', padding: theme.spacing(1, 2) },
  section: { padding: theme.spacing(1, 2) },
  actions: { padding: theme.spacing(1, 2, 2), '& > *': { marginRight: theme.spacing(1) } },
  error: { color: theme.palette.error.main, whiteSpace: 'pre-line', padding: theme.spacing(1, 2) },
  selected: { fontWeight: 600 },
}));

const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function NoteDialog({ action, cycle, onClose, onDone }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const label = formatMessageWithValues(`closure.mutation.${action}`, { code: cycle.code });
    const log = await dispatch(runCycleClosureAction(action, cycle.payment_cycle_id, note.trim(), label));
    setBusy(false);
    if (log?.status === MUTATION_SUCCESS) {
      onDone();
      return;
    }
    const text = mutationErrorText(log?.error);
    setError(text ? intl.formatMessage({ id: text, defaultMessage: text }) : formatMessage('closure.failed'));
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{formatMessageWithValues(`closure.dialog.${action}`, { code: cycle.code })}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" gutterBottom>{formatMessage(`closure.dialog.${action}.text`)}</Typography>
        <TextField fullWidth multiline required label={formatMessage('closure.note')} value={note}
          onChange={(e) => setNote(e.target.value)} />
        {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{formatMessage('closure.cancel')}</Button>
        <Button color="primary" variant="contained" onClick={submit} disabled={busy || !note.trim()}>
          {formatMessage(`closure.confirm.${action}`)}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function CheckTable({ rows, kind }) {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  if (!rows.length) {
    return <Typography variant="body2" color="textSecondary">{formatMessage(`closure.${kind}.none`)}</Typography>;
  }
  return (
    <Table
      module={MODULE_NAME}
      headers={['closure.col.item', 'closure.col.count', 'closure.col.amount', 'closure.col.refs']}
      itemFormatters={[
        (r) => formatMessage(`closure.check.${r.key}`),
        (r) => (r.count ?? 0).toLocaleString(),
        (r) => (r.amount !== undefined ? money(r.amount) : ''),
        (r) => (r.refs || []).slice(0, 10).join(', '),
      ]}
      items={rows}
    />
  );
}

export default function ClosurePage() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const when = (iso) => (iso ? formatDateTimeFromISO(modulesManager, null, toDisplayTime(iso)) : '');
  const rights = useSelector((store) => store.core?.user?.i_user?.rights ?? []);
  const canRequest = rights.includes(RIGHT_CLOSURE_REQUEST);
  const [cycles, setCycles] = useState(null);
  const [cycleId, setCycleId] = useState(null);
  const [cycle, setCycle] = useState(null);
  const [error, setError] = useState(null);
  const [dialog, setDialog] = useState(null);

  const loadCycle = async (id) => {
    setCycle(null);
    setError(null);
    const data = await dispatch(fetchCycleClosure(id));
    if (!data) setError(formatMessage('closure.loadFailed'));
    setCycle(data);
  };
  const loadCycles = async () => {
    const list = await dispatch(fetchCycleClosures());
    if (list === null) setError(formatMessage('closure.loadFailed'));
    setCycles(list || []);
    if (!cycleId && list?.length) setCycleId(list[0].id);
  };
  useEffect(() => { loadCycles(); }, []);
  useEffect(() => { if (cycleId) loadCycle(cycleId); }, [cycleId]);

  const done = () => {
    setDialog(null);
    loadCycles();
    loadCycle(cycleId);
  };
  const statusText = (c) => formatMessage(`closure.status.${c.status}${c.pending_action ? `.${c.pending_action}` : ''}`);
  const check = cycle?.checklist;

  return (
    <>
      <Paper className={classes.paper}>
        <Grid container className={classes.paperHeader}>
          <Grid item xs={12} className={classes.paperHeaderTitle}>{formatMessage('closure.cycles.title')}</Grid>
        </Grid>
        <Divider />
        <Typography className={classes.help}>{formatMessage('closure.help')}</Typography>
        {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
        <ProgressOrError progress={cycles === null} />
        {cycles && (
          <Table
            module={MODULE_NAME}
            headers={['closure.col.cycle', 'closure.col.from', 'closure.col.to', 'closure.col.status',
              'closure.col.closedAt']}
            itemFormatters={[
              (c) => (
                <Link component="button" onClick={() => setCycleId(c.id)}
                  className={c.id === cycleId ? classes.selected : undefined}>
                  {c.code}
                </Link>
              ),
              (c) => c.start_date,
              (c) => c.end_date,
              statusText,
              (c) => when(c.closed_at),
            ]}
            items={cycles}
          />
        )}
      </Paper>

      {cycleId && (
        <Paper className={classes.paper}>
          <Grid container className={classes.paperHeader}>
            <Grid item xs={12} className={classes.paperHeaderTitle}>
              {cycle ? formatMessageWithValues('closure.cycle.title', { code: cycle.code, status: statusText(cycle) })
                : formatMessage('closure.cycle.loading')}
            </Grid>
          </Grid>
          <Divider />
          <ProgressOrError progress={!cycle && !error} />
          {cycle && (
            <>
              <div className={classes.section}>
                <Typography variant="subtitle2" gutterBottom>{formatMessage('closure.blocks.title')}</Typography>
                <CheckTable rows={check.blocks} kind="blocks" />
              </div>
              <div className={classes.section}>
                <Typography variant="subtitle2" gutterBottom>{formatMessage('closure.exceptions.title')}</Typography>
                <CheckTable rows={check.exceptions} kind="exceptions" />
              </div>
              <Typography className={classes.help}>
                {formatMessageWithValues('closure.carryForward', {
                  count: (check.carry_forward.count ?? 0).toLocaleString(), amount: money(check.carry_forward.amount),
                })}
              </Typography>
              {canRequest && (
                <div className={classes.actions}>
                  {cycle.status === 'OPEN' && (
                    <Button color="primary" variant="contained" disabled={check.blocks.length > 0}
                      onClick={() => setDialog('requestCycleClosure')}>
                      {formatMessage('closure.action.requestCycleClosure')}
                    </Button>
                  )}
                  {cycle.status === 'CLOSED' && (
                    <Button color="primary" onClick={() => setDialog('requestCycleReopen')}>
                      {formatMessage('closure.action.requestCycleReopen')}
                    </Button>
                  )}
                </div>
              )}
              <div className={classes.section}>
                <Typography variant="subtitle2" gutterBottom>{formatMessage('closure.history.title')}</Typography>
                <Table
                  module={MODULE_NAME}
                  headers={['closure.col.when', 'closure.col.event', 'closure.col.by', 'closure.col.note']}
                  itemFormatters={[
                    (e) => when(e.at),
                    (e) => formatMessage(`closure.event.${e.kind}`),
                    (e) => e.user,
                    (e) => e.note,
                  ]}
                  items={cycle.history}
                />
              </div>
            </>
          )}
        </Paper>
      )}
      {dialog && cycle && <NoteDialog action={dialog} cycle={cycle} onClose={() => setDialog(null)} onDone={done} />}
    </>
  );
}
