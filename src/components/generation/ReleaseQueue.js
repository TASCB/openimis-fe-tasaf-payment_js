import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME, RIGHT_RELEASE_DISBURSEMENT } from '../../constants';
import { fetchDisbursementsAwaitingRelease, runDisbursementAction } from '../../actions';
import { mutationErrorText } from '../../utils/errors';

const MUTATION_SUCCESS = 2;

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, marginBottom: theme.spacing(2) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  body: { padding: theme.spacing(1, 2) },
  number: { textAlign: 'right', whiteSpace: 'nowrap' },
  error: { color: theme.palette.error.main, marginTop: theme.spacing(1), whiteSpace: 'pre-line' },
}));

const count = (v) => Number(v || 0).toLocaleString();
const money = (v) => `TZS ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// Signed disbursements the Disbursement Manager re-checks and releases to the E-Payment Officer.
export default function ReleaseQueue() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const rights = useSelector((s) => s.core?.user?.i_user?.rights ?? []);
  const canRelease = rights.includes(RIGHT_RELEASE_DISBURSEMENT);
  const [rows, setRows] = useState([]);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);

  const load = () => dispatch(fetchDisbursementsAwaitingRelease()).then((r) => setRows(r.data || []));
  useEffect(() => { if (canRelease) load(); }, [canRelease]);

  if (!canRelease || (!rows.length && !done)) return null;

  const release = async () => {
    setBusy(true);
    setError(null);
    const label = formatMessageWithValues('mutation.releaseDisbursementLabel', { code: confirming.code });
    const log = await dispatch(runDisbursementAction('releaseDisbursement', confirming.id, label));
    setBusy(false);
    if (log?.status === MUTATION_SUCCESS) {
      setDone(formatMessageWithValues('release.done', { code: confirming.code }));
      setConfirming(null);
      load();
      return;
    }
    const text = mutationErrorText(log?.error);
    setError(text ? intl.formatMessage({ id: text, defaultMessage: text }) : formatMessage('release.failed'));
  };

  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.paperHeaderTitle}>{formatMessage('release.title')}</Grid>
      </Grid>
      <Divider />
      <div className={classes.body}>
        <Typography variant="body2" color="textSecondary">{formatMessage('release.help')}</Typography>
        {!!done && <Typography variant="body2">{done}</Typography>}
        {!!rows.length && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{formatMessage('window.summary.col.code')}</TableCell>
                <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                <TableCell className={classes.number}>{formatMessage('window.summary.col.signed')}</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    {r.code}
                    {r.kind ? ` · ${formatMessage(`window.kind.${r.kind}`)}` : ''}
                  </TableCell>
                  <TableCell>{r.window || r.payroll || '-'}</TableCell>
                  <TableCell className={classes.number}>
                    {r.signed ? `${count(r.signed.payees)} · ${money(r.signed.amount)}` : '-'}
                  </TableCell>
                  <TableCell align="right">
                    <Button color="primary" variant="contained" size="small" onClick={() => setConfirming(r)}>
                      {formatMessage('button.release')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      {!!confirming && (
        <Dialog open onClose={busy ? undefined : () => setConfirming(null)} maxWidth="sm" fullWidth>
          <DialogTitle>{formatMessageWithValues('release.dialog.title', { code: confirming.code })}</DialogTitle>
          <DialogContent>
            <Typography variant="body2">{formatMessage('release.dialog.text')}</Typography>
            {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirming(null)} disabled={busy}>{formatMessage('button.cancel')}</Button>
            <Button color="primary" variant="contained" onClick={release} disabled={busy}>
              {formatMessage('button.release')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Paper>
  );
}
