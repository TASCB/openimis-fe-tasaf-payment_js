import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Grid, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { useHistory, useModulesManager, useTranslations } from '@openimis/fe-core';
import {
  Breakdown, EmptyState, SectionCard, StatCard,
} from '@openimis/fe-tasaf_common';

import { MODULE_NAME, RIGHT_REPORTS } from '../constants';
import { fetchDashboardMoney } from '../actions';

const useStyles = makeStyles((theme) => ({
  picker: { minWidth: 260, marginBottom: theme.spacing(2) },
  row: { cursor: 'pointer' },
  current: { backgroundColor: theme.palette.action.selected },
  num: { textAlign: 'right', whiteSpace: 'nowrap' },
  name: { whiteSpace: 'nowrap' },
}));

const OUTCOMES = ['repaid', 'muse_withdrawn', 'lapsed', 'held', 'unexplained'];

const short = (v) => new Intl.NumberFormat('en-US', {
  notation: Math.abs(Number(v) || 0) >= 100000 ? 'compact' : 'standard', maximumFractionDigits: 1,
}).format(Number(v) || 0);
const tzs = (v) => `TZS ${short(v)}`;
const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');

// Money for one payment window: what was generated, sent, paid and returned, and where returned money went.
export default function DashboardMoney() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const history = useHistory();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const rights = useSelector((s) => s.core?.user?.i_user?.rights ?? []);
  const [windowId, setWindowId] = useState(null);
  const [data, setData] = useState(null);
  const t = (key) => formatMessage(`dashboard.money.${key}`);

  useEffect(() => {
    let live = true;
    dispatch(fetchDashboardMoney(windowId)).then((result) => { if (live) setData(result); });
    return () => { live = false; };
  }, [windowId]);

  if (!data) return null;
  if (data.error) return <SectionCard title={t('title')}><EmptyState text={t('loadFailed')} /></SectionCard>;
  if (!data.window) return <SectionCard title={t('title')}><EmptyState text={t('empty')} /></SectionCard>;

  const report = (key) => (rights.includes(RIGHT_REPORTS)
    ? () => history.push({ pathname: '/reports', search: `?tab=payment&report=${key}` }) : null);
  const m = data.totals;
  const payees = (n) => formatMessageWithValues('dashboard.money.payees', { count: (n || 0).toLocaleString() });
  const cards = [
    ['generated', m.generated_amount, payees(m.generated)],
    ['sent', m.sent_amount, payees(m.sent)],
    ['paid', m.paid_amount, formatMessageWithValues('dashboard.money.ofSent', { pct: pct(m.paid_amount, m.sent_amount) })],
    ['returned', m.returned_amount, payees(m.returned)],
    ['notReported', m.not_reported_amount, payees(m.not_reported)],
    ['charges', m.charges, t('chargesCaption')],
  ];

  return (
    <SectionCard title={formatMessageWithValues('dashboard.money.titleFor', { window: data.window.code })}>
      <TextField
        select
        variant="outlined"
        size="small"
        className={classes.picker}
        label={t('window')}
        value={data.window.id}
        onChange={(e) => setWindowId(e.target.value)}
      >
        {data.windows.map((w) => <MenuItem key={w.id} value={w.id}>{w.code}</MenuItem>)}
      </TextField>

      <Grid container spacing={2}>
        {cards.map(([key, amount, caption]) => (
          <Grid item xs={12} sm={4} md={2} key={key}>
            <StatCard label={`${t(key)} (TZS)`} value={short(amount)} caption={caption} primary={key === 'paid'} />
          </Grid>
        ))}
      </Grid>

      <Box mt={3}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <SectionCard title={t('returnedTitle')} actionLabel={t('open')} onAction={report('sentReturned')}>
              <Breakdown
                items={OUTCOMES.map((key) => {
                  const o = data.returned.find((r) => r.key === key) || {};
                  return { key, label: t(`outcome.${key}`), value: o.amount || 0 };
                })}
                emptyText={t('noReturns')}
              />
            </SectionCard>
          </Grid>
          <Grid item xs={12} md={4}>
            <SectionCard title={t('channelTitle')} actionLabel={t('open')} onAction={report('epaymentByFsp')}>
              <Breakdown
                items={data.channels.map((c) => ({
                  key: c.channel, label: t(`channel.${c.channel}`), value: c.sent_amount,
                }))}
                emptyText={t('empty')}
              />
            </SectionCard>
          </Grid>
          <Grid item xs={12} md={4}>
            <SectionCard title={t('fspTitle')} actionLabel={t('open')} onAction={report('epaymentByFsp')}>
              {data.fsps.length ? (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('fsp')}</TableCell>
                      <TableCell className={classes.num}>{t('sent')}</TableCell>
                      <TableCell className={classes.num}>{t('paidShare')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.fsps.map((f) => (
                      <TableRow key={f.fsp}>
                        <TableCell className={classes.name}>{f.fsp || '—'}</TableCell>
                        <TableCell className={classes.num}>{short(f.sent_amount)}</TableCell>
                        <TableCell className={classes.num}>{pct(f.paid_amount, f.sent_amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : <EmptyState text={t('empty')} />}
            </SectionCard>
          </Grid>
        </Grid>
      </Box>

      <Box mt={3}>
        <SectionCard title={t('trendTitle')} actionLabel={t('open')} onAction={report('reconciliationByArea')}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['window', 'sent', 'paid', 'returned', 'notReported', 'paidShare'].map((key) => (
                  <TableCell key={key} className={key === 'window' ? undefined : classes.num}>{t(key)}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.trend.map((w) => (
                <TableRow
                  key={w.id}
                  hover
                  className={`${classes.row} ${w.id === data.window.id ? classes.current : ''}`}
                  onClick={() => setWindowId(w.id)}
                >
                  <TableCell>{w.code}</TableCell>
                  <TableCell className={classes.num}>{tzs(w.sent_amount)}</TableCell>
                  <TableCell className={classes.num}>{tzs(w.paid_amount)}</TableCell>
                  <TableCell className={classes.num}>{tzs(w.returned_amount)}</TableCell>
                  <TableCell className={classes.num}>{tzs(w.not_reported_amount)}</TableCell>
                  <TableCell className={classes.num}>{pct(w.paid_amount, w.sent_amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      </Box>
    </SectionCard>
  );
}
