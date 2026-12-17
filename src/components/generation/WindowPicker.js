import React, { useState, useEffect } from 'react';
import { useIntl } from 'react-intl';

import {
  Box, Checkbox, FormControlLabel, Radio, TextField, Tooltip, Typography,
  Table, TableHead, TableBody, TableRow, TableCell, TablePagination,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';

import { useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';

const ROWS_PER_PAGE = [10, 20, 50];

const useStyles = makeStyles((theme) => ({
  filters: { display: 'flex', alignItems: 'center', gap: theme.spacing(3), marginBottom: theme.spacing(1) },
  search: { width: 320 },
  row: { cursor: 'pointer' },
  disabledRow: { '& td': { color: theme.palette.text.disabled } },
  numberCell: { textAlign: 'right', whiteSpace: 'nowrap' },
  nowrap: { whiteSpace: 'nowrap' },
  hint: { color: theme.palette.text.secondary, fontSize: '0.75rem' },
}));

const count = (v) => (v === null || v === undefined ? '…' : Number(v).toLocaleString());

// Newest window first; a window without dates goes last.
const byEndDate = (a, b) => (b.end_date || '').localeCompare(a.end_date || '') || (a.code || '').localeCompare(b.code || '');

function WindowPicker({ windows, countsLoading, windowId, onSelect }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const intl = useIntl();
  const [search, setSearch] = useState('');
  const [showNotReady, setShowNotReady] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(ROWS_PER_PAGE[0]);

  useEffect(() => setPage(0), [search, showNotReady]);

  const why = (w) => {
    if (w.blocked) return formatMessage(`generation.window.blocked.${w.blocked.split('.').pop()}`);
    if (w.ready === 0) return formatMessage('generation.window.blocked.nothing_ready');
    return null;
  };
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (w) => {
    const text = [w.code, ...w.payrolls.map((p) => p.name)].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const shown = windows
    .filter((w) => showNotReady || countsLoading || w.ready !== 0)
    .filter(matches)
    .sort(byEndDate);
  const hiddenNotReady = countsLoading || showNotReady ? 0 : windows.filter((w) => w.ready === 0).length;
  const pageRows = shown.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  return (
    <>
      <Box className={classes.filters}>
        <TextField
          className={classes.search}
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          label={formatMessage('generation.window.search')}
        />
        <FormControlLabel
          control={<Checkbox color="primary" checked={showNotReady} onChange={(e) => setShowNotReady(e.target.checked)} />}
          label={formatMessageWithValues('generation.window.showNotReady', { count: hiddenNotReady })}
          disabled={countsLoading}
        />
      </Box>
      {!shown.length ? (
        <Typography variant="body2" color="textSecondary">{formatMessage(words.length ? 'generation.window.noMatch' : 'generation.window.none')}</Typography>
      ) : (
        <>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" />
                <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                <TableCell>{formatMessage('generation.window.col.end')}</TableCell>
                <TableCell>{formatMessage('generation.window.col.payrolls')}</TableCell>
                <TableCell>{formatMessage('generation.window.col.next')}</TableCell>
                <TableCell className={classes.numberCell}>{formatMessage('generation.window.col.readyOfLeft')}</TableCell>
                <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.amount')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((w) => {
                const reason = why(w);
                const notReady = w.ready !== null && w.ready !== undefined && w.ready < w.payees_left;
                return (
                  <TableRow
                    key={w.payment_cycle_id}
                    hover={!reason}
                    selected={w.payment_cycle_id === windowId}
                    className={reason ? classes.disabledRow : classes.row}
                    onClick={() => !reason && onSelect(w.payment_cycle_id)}
                  >
                    <TableCell padding="checkbox">
                      <Radio color="primary" size="small" disabled={!!reason} checked={w.payment_cycle_id === windowId} />
                    </TableCell>
                    <TableCell>{w.code}</TableCell>
                    <TableCell className={classes.nowrap}>
                      {w.end_date ? intl.formatDate(w.end_date, { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                    </TableCell>
                    <TableCell className={classes.nowrap}>
                      <Tooltip title={w.payrolls.map((p) => p.name).join(', ')}>
                        <span>{formatMessageWithValues('generation.window.payrollCount', { count: w.payrolls.length })}</span>
                      </Tooltip>
                    </TableCell>
                    <TableCell>{reason || formatMessage(`window.kind.${w.next}`)}</TableCell>
                    <TableCell className={classes.numberCell}>
                      {w.ready === null || w.ready === undefined ? count(null) : (
                        <Tooltip title={notReady ? formatMessageWithValues('generation.window.notReadyHint', {
                          count: (w.payees_left - w.ready).toLocaleString(),
                        }) : ''}
                        >
                          <span>
                            {formatMessageWithValues('generation.window.readyOfLeft', {
                              ready: count(w.ready), left: count(w.payees_left),
                            })}
                          </span>
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell className={classes.numberCell}>{count(w.amount_left)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={shown.length}
            page={Math.min(page, Math.max(0, Math.ceil(shown.length / rowsPerPage) - 1))}
            rowsPerPage={rowsPerPage}
            rowsPerPageOptions={ROWS_PER_PAGE}
            onPageChange={(e, p) => setPage(p)}
            onRowsPerPageChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }}
          />
        </>
      )}
      {countsLoading && <Typography className={classes.hint}>{formatMessage('generation.window.counting')}</Typography>}
    </>
  );
}

export default WindowPicker;
