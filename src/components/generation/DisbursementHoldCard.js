import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import {
  Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, Grid, Paper,
  TextField, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchDisbursementHoldOptions, fetchDisbursementReport, runDisbursementAction } from '../../actions';
import { mutationErrorText } from '../../utils/errors';

const DISBURSEMENT_MODEL = 'tasaf_payment.disbursement';
const MUTATION_SUCCESS = 2;

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: 0, marginBottom: theme.spacing(2) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end' },
  body: { padding: theme.spacing(1, 2) },
  districts: { maxHeight: 260, overflowY: 'auto', margin: theme.spacing(1, 0) },
  error: { color: theme.palette.error.main, marginTop: theme.spacing(1), whiteSpace: 'pre-line' },
}));

const money = (v) => `TZS ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// The Internal Auditor or the DFA, at their step, holds named districts or households out of a disbursement.
export default function DisbursementHoldCard({ request }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [options, setOptions] = useState(null);
  const [open, setOpen] = useState(false);
  const [districts, setDistricts] = useState([]);
  const [hhids, setHhids] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const id = request?.entityModel === DISBURSEMENT_MODEL ? request.objectId : null;

  const load = () => dispatch(fetchDisbursementHoldOptions(id)).then((r) => setOptions(r.data));
  useEffect(() => {
    if (id && request?.status === 'PENDING') load();
  }, [id, request?.status, request?.currentStepOrder]);

  if (!id || !options?.can_hold) return null;

  const households = hhids.split(/[\s,;]+/).map((h) => h.trim()).filter(Boolean);
  const toggle = (districtId) => setDistricts((list) => (
    list.includes(districtId) ? list.filter((d) => d !== districtId) : [...list, districtId]));

  const hold = async () => {
    setBusy(true);
    setError(null);
    const label = formatMessage('mutation.holdLabel');
    const log = await dispatch(runDisbursementAction('holdDisbursementPayees', id, label, {
      reason, districtIds: districts, hhids: households,
    }));
    setBusy(false);
    if (log?.status === MUTATION_SUCCESS) {
      setOpen(false);
      setDistricts([]);
      setHhids('');
      setReason('');
      setDone(formatMessage('hold.done'));
      load();
      dispatch(fetchDisbursementReport(id));
      return;
    }
    const text = mutationErrorText(log?.error);
    setError(text ? intl.formatMessage({ id: text, defaultMessage: text }) : formatMessage('hold.failed'));
  };

  return (
    <Paper className={classes.paper}>
      <Grid container alignItems="center" className={classes.paperHeader}>
        <Grid item xs={8} className={classes.paperHeaderTitle}>{formatMessage('hold.title')}</Grid>
        <Grid item xs={4} className={classes.paperHeaderAction}>
          <Button color="primary" onClick={() => setOpen(true)}>{formatMessage('button.hold')}</Button>
        </Grid>
      </Grid>
      <Divider />
      <div className={classes.body}>
        <Typography variant="body2" color="textSecondary">{done || formatMessage('hold.help')}</Typography>
      </div>
      {open && (
        <Dialog open onClose={busy ? undefined : () => setOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{formatMessage('hold.dialog.title')}</DialogTitle>
          <DialogContent>
            <Typography variant="body2">{formatMessage('hold.dialog.districts')}</Typography>
            <div className={classes.districts}>
              {(options.districts || []).map((d) => (
                <div key={d.id}>
                  <FormControlLabel
                    control={(
                      <Checkbox color="primary" checked={districts.includes(d.id)} onChange={() => toggle(d.id)} />
                    )}
                    label={formatMessageWithValues('hold.dialog.district', {
                      name: d.name, payees: Number(d.payees).toLocaleString(), amount: money(d.amount),
                    })}
                  />
                </div>
              ))}
            </div>
            <TextField
              fullWidth
              multiline
              rows={2}
              variant="outlined"
              label={formatMessage('hold.dialog.hhids')}
              value={hhids}
              onChange={(e) => setHhids(e.target.value)}
            />
            <TextField
              fullWidth
              required
              variant="outlined"
              margin="normal"
              label={formatMessage('hold.dialog.reason')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} disabled={busy}>{formatMessage('button.cancel')}</Button>
            <Button
              color="primary"
              variant="contained"
              onClick={hold}
              disabled={busy || !reason.trim() || (!districts.length && !households.length)}
            >
              {formatMessage('button.hold')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Paper>
  );
}
DisbursementHoldCard.matches = (request) => request?.entityModel === DISBURSEMENT_MODEL && !!request?.objectId;
