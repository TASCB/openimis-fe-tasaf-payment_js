import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { ProgressOrError, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchWindowSignoffSummary } from '../../actions';

const useStyles = makeStyles((theme) => ({
  title: { fontWeight: 600, margin: theme.spacing(2, 0, 1) },
  number: { textAlign: 'right', whiteSpace: 'nowrap' },
}));

const count = (v) => Number(v || 0).toLocaleString();
const money = (v) => `TZS ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// Each sign-off of a window: signed = sent + waiting to submit + dropped at release; held and removed apart.
export default function WindowSignoffSummary({ paymentCycleId, refreshKey }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!paymentCycleId) return;
    setRows(null);
    setError(null);
    dispatch(fetchWindowSignoffSummary(paymentCycleId)).then((r) => {
      if (r.error) setError(formatMessage('window.summary.failed'));
      setRows(r.data || []);
    });
  }, [paymentCycleId, refreshKey]);

  if (!paymentCycleId) return null;
  const cell = (pair) => (pair?.payees ? `${count(pair.payees)} · ${money(pair.amount)}` : '-');
  const columns = ['signed', 'sent', 'waiting_submit', 'dropped', 'held', 'removed'];

  return (
    <>
      <Typography variant="body2" className={classes.title}>{formatMessage('window.summary.title')}</Typography>
      <ProgressOrError progress={rows === null && !error} error={error} />
      {rows && !rows.length && (
        <Typography variant="body2" color="textSecondary">{formatMessage('window.summary.none')}</Typography>
      )}
      {!!rows?.length && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{formatMessage('window.summary.col.code')}</TableCell>
              <TableCell>{formatMessage('window.summary.col.status')}</TableCell>
              {columns.map((c) => (
                <TableCell key={c} className={classes.number}>{formatMessage(`window.summary.col.${c}`)}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  {r.code}
                  {r.kind ? ` · ${formatMessage(`window.kind.${r.kind}`)}` : ''}
                </TableCell>
                <TableCell>{formatMessage(`disbursement.status.${r.status}`)}</TableCell>
                {columns.map((c) => <TableCell key={c} className={classes.number}>{cell(r[c])}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
