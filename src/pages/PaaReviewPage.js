import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, MenuItem, Paper, TextField,
  Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  formatDateTimeFromISO, ProgressOrError, Table, useModulesManager, useTranslations,
} from '@openimis/fe-core';
import { toDisplayTime } from '@openimis/fe-tasaf_common';

import { MODULE_NAME, RIGHT_PAA_REVIEW_CONFIRM, RIGHT_PAA_REVIEW_OVERRIDE } from '../constants';
import { confirmPaaReview, fetchPaaReviewCycles, fetchPaaReviews, overridePaaReview } from '../actions';
import { mutationErrorText } from '../utils/errors';

const MUTATION_SUCCESS = 2;

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: theme.spacing(0, 0, 4) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  help: { color: theme.palette.grey[600], fontSize: '0.8125rem', padding: theme.spacing(1, 2) },
  picker: { padding: theme.spacing(1, 2), minWidth: 260 },
  error: { color: theme.palette.error.main, whiteSpace: 'pre-line', padding: theme.spacing(1, 0) },
  overdue: { color: theme.palette.error.main },
  field: { marginTop: theme.spacing(2) },
}));

const parseExclusions = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
  const [hhid, ...rest] = line.split(',');
  return { hhid: hhid.trim(), reason: rest.join(',').trim() };
});

function DecisionDialog({ kind, review, onClose, onDone }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [note, setNote] = useState(review.note || '');
  const [excluded, setExcluded] = useState(
    (review.exclusions || []).map((e) => `${e.hhid}, ${e.reason}`).join('\n'),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const exclusions = parseExclusions(excluded);
  const missingReason = exclusions.some((e) => !e.reason);
  const canSend = kind === 'confirm' ? !missingReason : !!note.trim();

  const submit = async () => {
    setBusy(true);
    setError(null);
    const label = formatMessageWithValues(`paaReview.mutation.${kind}`, { district: review.district });
    const log = await dispatch(kind === 'confirm'
      ? confirmPaaReview(review.id, note.trim(), exclusions, label)
      : overridePaaReview(review.id, note.trim(), label));
    setBusy(false);
    if (log?.status === MUTATION_SUCCESS) {
      onDone();
      return;
    }
    const text = mutationErrorText(log?.error);
    const [key, ...detail] = (text || '').split(' ');
    setError(text ? [intl.formatMessage({ id: key, defaultMessage: key }), ...detail].join(' ')
      : formatMessage('paaReview.failed'));
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{formatMessageWithValues(`paaReview.dialog.${kind}`, { district: review.district })}</DialogTitle>
      <DialogContent>
        <Typography variant="body2">
          {formatMessageWithValues(`paaReview.dialog.${kind}.text`, { households: review.households })}
        </Typography>
        {kind === 'confirm' && (
          <TextField fullWidth multiline minRows={3} className={classes.field} value={excluded}
            label={formatMessage('paaReview.exclusions')} helperText={formatMessage('paaReview.exclusions.help')}
            error={missingReason} onChange={(e) => setExcluded(e.target.value)} />
        )}
        <TextField fullWidth multiline className={classes.field} required={kind === 'override'} value={note}
          label={formatMessage(`paaReview.note.${kind}`)} onChange={(e) => setNote(e.target.value)} />
        {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{formatMessage('paaReview.cancel')}</Button>
        <Button color="primary" variant="contained" onClick={submit} disabled={busy || !canSend}>
          {formatMessageWithValues(`paaReview.send.${kind}`, { count: exclusions.length })}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function PaaReviewPage() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const when = (iso) => (iso ? formatDateTimeFromISO(modulesManager, null, toDisplayTime(iso)) : '');
  const rights = useSelector((store) => store.core?.user?.i_user?.rights ?? []);
  const canConfirm = rights.includes(RIGHT_PAA_REVIEW_CONFIRM);
  const canOverride = rights.includes(RIGHT_PAA_REVIEW_OVERRIDE);
  const [cycles, setCycles] = useState(null);
  const [cycleId, setCycleId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [dialog, setDialog] = useState(null);

  const load = async (id) => {
    setData(null);
    const result = await dispatch(fetchPaaReviews(id));
    if (!result) setError(formatMessage('paaReview.loadFailed'));
    setData(result);
  };
  useEffect(() => {
    (async () => {
      const list = await dispatch(fetchPaaReviewCycles());
      if (list === null) setError(formatMessage('paaReview.loadFailed'));
      setCycles(list || []);
      if (list?.length) setCycleId(list[0].id);
    })();
  }, []);
  useEffect(() => { if (cycleId) load(cycleId); }, [cycleId]);

  const actions = (r) => {
    if (r.generated) return formatMessage('paaReview.generated');
    return (
      <>
        {canConfirm && !r.overdue && r.status !== 'OVERRIDDEN' && (
          <Button size="small" color="primary" onClick={() => setDialog({ kind: 'confirm', review: r })}>
            {formatMessage(r.status === 'PENDING' ? 'paaReview.action.confirm' : 'paaReview.action.change')}
          </Button>
        )}
        {canOverride && r.status === 'PENDING' && (
          <Button size="small" onClick={() => setDialog({ kind: 'override', review: r })}>
            {formatMessage('paaReview.action.override')}
          </Button>
        )}
      </>
    );
  };

  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.paperHeaderTitle}>{formatMessage('paaReview.title')}</Grid>
      </Grid>
      <Divider />
      <Typography className={classes.help}>{formatMessage('paaReview.help')}</Typography>
      {error && <Typography variant="body2" className={classes.help}>{error}</Typography>}
      <ProgressOrError progress={cycles === null} />
      {cycles && !cycles.length && <Typography className={classes.help}>{formatMessage('paaReview.none')}</Typography>}
      {!!cycles?.length && (
        <TextField select className={classes.picker} label={formatMessage('paaReview.cycle')} value={cycleId}
          onChange={(e) => setCycleId(e.target.value)}>
          {cycles.map((c) => <MenuItem key={c.id} value={c.id}>{c.code}</MenuItem>)}
        </TextField>
      )}
      <ProgressOrError progress={!!cycleId && !data && !error} />
      {data && (
        <Table
          module={MODULE_NAME}
          headers={['paaReview.col.district', 'paaReview.col.households', 'paaReview.col.deadline',
            'paaReview.col.status', 'paaReview.col.excluded', 'paaReview.col.decided', 'paaReview.col.note', '']}
          itemFormatters={[
            (r) => r.district,
            (r) => (r.households ?? 0).toLocaleString(),
            (r) => <span className={r.overdue ? classes.overdue : undefined}>{r.deadline}</span>,
            (r) => formatMessage(`paaReview.status.${r.status}`),
            (r) => (r.exclusions.length ? r.exclusions.map((e) => e.hhid).join(', ') : ''),
            (r) => (r.decided_at ? formatMessageWithValues('paaReview.decidedBy',
              { by: r.decided_by, at: when(r.decided_at) }) : ''),
            (r) => r.note,
            actions,
          ]}
          items={data.reviews}
        />
      )}
      {dialog && (
        <DecisionDialog kind={dialog.kind} review={dialog.review} onClose={() => setDialog(null)}
          onDone={() => { setDialog(null); load(cycleId); }} />
      )}
    </Paper>
  );
}
