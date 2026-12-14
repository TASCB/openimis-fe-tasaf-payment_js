import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import {
  Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, Paper, TextField, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  ProgressOrError, Table, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import {
  fetchDisbursementFlagged, fetchDisbursementPayees, fetchReturnedDisbursements, runDisbursementAction,
} from '../../actions';
import { mutationErrorText } from '../../utils/errors';

const MUTATION_SUCCESS = 2;
const PAYEE_PAGE = 50;

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: theme.spacing(4, 0, 0) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  help: { color: theme.palette.grey[600], fontSize: '0.8125rem', padding: theme.spacing(1, 2, 0) },
  tableWrap: { overflowX: 'auto' },
  actions: { whiteSpace: 'nowrap', '& > *': { marginLeft: theme.spacing(1) } },
  error: { color: theme.palette.error.main, marginTop: theme.spacing(1), whiteSpace: 'pre-line' },
  search: { marginBottom: theme.spacing(1) },
}));

const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
const parse = (raw) => {
  if (!raw || typeof raw !== 'string') return raw || null;
  try { return JSON.parse(raw); } catch (e) { return null; }
};

function ActionDialog({ action, disbursement, onClose, onDone }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [reason, setReason] = useState('');
  const [hhid, setHhid] = useState('');
  const [payees, setPayees] = useState(null);
  const [payeeCount, setPayeeCount] = useState(0);
  const [chosen, setChosen] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const removing = action === 'removeDisbursementPayees';
  const resubmitting = action === 'resubmitDisbursement';
  const [flagged, setFlagged] = useState(null);
  const [picked, setPicked] = useState([]);

  // Flagged payees (named by the signer, repeated household, shared account) start ticked.
  useEffect(() => {
    if (!removing && !resubmitting) return;
    dispatch(fetchDisbursementFlagged(disbursement.uuid)).then((r) => {
      const list = parse(r?.payload?.data?.disbursementFlaggedPayees) || [];
      setFlagged(list);
      setPicked(list.map((f) => f.uuid));
      if (removing) setChosen((c) => [...new Set([...c, ...list.map((f) => f.uuid)])]);
    });
  }, []);
  const togglePicked = (uuid) => setPicked((c) => (c.includes(uuid) ? c.filter((x) => x !== uuid) : [...c, uuid]));
  const signerComment = disbursement.returned?.comment || '';

  const search = async () => {
    setPayees(null);
    const params = [`first: ${PAYEE_PAGE}`, 'orderBy: ["payment_account__group_beneficiary__group__code"]'];
    if (hhid.trim()) params.push(`hhid: "${hhid.trim().replace(/"/g, '')}"`);
    const r = await dispatch(fetchDisbursementPayees(disbursement.uuid, params));
    if (r?.error || !r?.payload?.data) {
      setError(formatMessage('disbursement.returned.payeesFailed'));
      setPayees([]);
      return;
    }
    const page = r.payload.data.paylistItem;
    setPayeeCount(page?.totalCount ?? 0);
    setPayees((page?.edges || []).map((e) => e.node));
  };
  useEffect(() => { if (removing) search(); }, [removing]);

  const needsReason = !resubmitting;
  const ready = !busy && (!needsReason || reason.trim()) && (!removing || chosen.length)
    && (!resubmitting || flagged !== null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const label = formatMessageWithValues(`disbursement.returned.mutation.${action}`, { code: disbursement.code });
    const dropping = resubmitting && picked.length ? picked : null;
    const log = await dispatch(runDisbursementAction(action, disbursement.uuid, label, {
      reason: needsReason ? reason.trim() : (dropping ? signerComment || formatMessage('disbursement.returned.flagged.reason') : undefined),
      itemUuids: removing ? chosen : (dropping || undefined),
    }));
    setBusy(false);
    if (log?.status === MUTATION_SUCCESS) {
      onDone();
      return;
    }
    const text = mutationErrorText(log?.error);
    setError(text ? intl.formatMessage({ id: text, defaultMessage: text }) : formatMessage('disbursement.returned.failed'));
  };

  const toggle = (uuid) => setChosen((c) => (c.includes(uuid) ? c.filter((x) => x !== uuid) : [...c, uuid]));

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth={removing ? 'md' : 'sm'} fullWidth>
      <DialogTitle>
        {formatMessageWithValues(`disbursement.returned.dialog.${action}`, { code: disbursement.code })}
      </DialogTitle>
      <DialogContent>
        {removing && (
          <>
            <Grid container spacing={1} alignItems="center" className={classes.search}>
              <Grid item xs={8}>
                <TextField
                  fullWidth
                  label={formatMessage('disbursement.returned.hhid')}
                  value={hhid}
                  onChange={(e) => setHhid(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') search(); }}
                />
              </Grid>
              <Grid item xs={4}>
                <Button color="primary" onClick={search}>{formatMessage('disbursement.returned.search')}</Button>
              </Grid>
            </Grid>
            <ProgressOrError progress={payees === null} />
            {payees !== null && (
              <>
                <Typography variant="body2" color="textSecondary">
                  {formatMessageWithValues('disbursement.returned.payeesShown', {
                    shown: payees.length, total: payeeCount, chosen: chosen.length,
                  })}
                </Typography>
                <div className={classes.tableWrap}>
                  <Table
                    module={MODULE_NAME}
                    headers={['', 'disbursement.returned.col.hhid', 'disbursement.returned.col.account',
                      'disbursement.returned.col.fsp', 'disbursement.returned.col.amount']}
                    itemFormatters={[
                      (p) => <Checkbox size="small" checked={chosen.includes(p.uuid)} onChange={() => toggle(p.uuid)} />,
                      (p) => p.paymentAccount?.groupBeneficiary?.group?.code,
                      (p) => `${p.paymentAccount?.accountName || ''} ${p.paymentAccount?.accountNumber || ''}`.trim(),
                      (p) => p.paymentAccount?.fspName,
                      (p) => money(p.amount),
                    ]}
                    items={payees}
                  />
                </div>
              </>
            )}
          </>
        )}
        {removing && !!flagged?.length && (
          <Typography variant="body2" color="textSecondary">
            {formatMessageWithValues('disbursement.returned.flagged.preselected', { count: flagged.length })}
          </Typography>
        )}
        {resubmitting && (
          <>
            <ProgressOrError progress={flagged === null} />
            {flagged !== null && !flagged.length && (
              <Typography variant="body2">{formatMessage('disbursement.returned.resubmitText')}</Typography>
            )}
            {!!flagged?.length && (
              <>
                <Typography variant="body2">
                  {formatMessageWithValues('disbursement.returned.flagged.text', { count: flagged.length })}
                </Typography>
                <div className={classes.tableWrap}>
                  <Table
                    module={MODULE_NAME}
                    headers={['', 'disbursement.returned.col.hhid', 'disbursement.returned.col.account',
                      'disbursement.returned.col.amount', 'disbursement.returned.col.why']}
                    itemFormatters={[
                      (f) => <Checkbox size="small" checked={picked.includes(f.uuid)} onChange={() => togglePicked(f.uuid)} />,
                      (f) => f.hhid,
                      (f) => `${f.account} ${f.fsp || ''}`.trim(),
                      (f) => money(f.amount),
                      (f) => f.reasons.map((r) => formatMessage(`disbursement.returned.flagged.${r}`)).join('; '),
                    ]}
                    items={flagged}
                  />
                </div>
              </>
            )}
          </>
        )}
        {needsReason && (
          <TextField
            fullWidth
            multiline
            required
            label={formatMessage('disbursement.returned.reason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
        {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{formatMessage('disbursement.returned.close')}</Button>
        <Button color="primary" variant="contained" onClick={submit} disabled={!ready}>
          {resubmitting && picked.length
            ? formatMessageWithValues('disbursement.returned.confirm.removeAndResubmit', { count: picked.length })
            : formatMessage(`disbursement.returned.confirm.${action}`)}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function ReturnedDisbursements({ onChanged }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);

  const load = async () => {
    const r = await dispatch(fetchReturnedDisbursements());
    if (r?.error || !r?.payload?.data) {
      setError(formatMessage('disbursement.returned.loadFailed'));
      setRows([]);
      return;
    }
    setError(null);
    setRows((r.payload.data.disbursement?.edges || []).map((e) => ({
      ...e.node, totals: parse(e.node.totals) || {}, returned: parse(e.node.returned) || {},
    })));
  };
  useEffect(() => { load(); }, []);

  if (rows === null) return null;
  if (!rows.length && !error) return null;

  const button = (d, action) => (
    <Button size="small" color="primary" variant={action === 'resubmitDisbursement' ? 'contained' : 'text'}
      onClick={() => setOpen({ action, disbursement: d })}>
      {formatMessage(`disbursement.returned.action.${action}`)}
    </Button>
  );

  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.paperHeaderTitle}>
          {formatMessageWithValues('disbursement.returned.title', { count: rows.length })}
        </Grid>
      </Grid>
      <Divider />
      <Typography className={classes.help}>{formatMessage('disbursement.returned.help')}</Typography>
      {error && <Typography variant="body2" className={classes.error}>{error}</Typography>}
      <div className={classes.tableWrap}>
        <Table
          module={MODULE_NAME}
          headers={['disbursement.returned.col.code', 'disbursement.returned.col.payroll',
            'disbursement.returned.col.payees', 'disbursement.returned.col.total',
            'disbursement.returned.col.by', 'disbursement.returned.col.comment', '']}
          itemFormatters={[
            (d) => d.code,
            (d) => [d.payroll?.name, d.paymentCycle?.code].filter(Boolean).join(' — '),
            (d) => (d.totals.payees ?? 0).toLocaleString(),
            (d) => `TZS ${money(d.totals.amount)}`,
            (d) => [d.returned.by, d.returned.step].filter(Boolean).join(', '),
            (d) => d.returned.comment || '-',
            (d) => (
              <span className={classes.actions}>
                {button(d, 'removeDisbursementPayees')}
                {button(d, 'cancelDisbursement')}
                {button(d, 'resubmitDisbursement')}
              </span>
            ),
          ]}
          items={rows}
        />
      </div>
      {open && (
        <ActionDialog
          action={open.action}
          disbursement={open.disbursement}
          onClose={() => setOpen(null)}
          onDone={() => { setOpen(null); load(); if (onChanged) onChanged(); }}
        />
      )}
    </Paper>
  );
}
