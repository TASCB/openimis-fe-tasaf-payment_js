import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Radio, RadioGroup,
  Tooltip, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import GetAppIcon from '@material-ui/icons/GetApp';
import ReplayIcon from '@material-ui/icons/Replay';
import SendIcon from '@material-ui/icons/Send';
import {
  clearConfirm, coreAlert, coreConfirm, downloadExport, formatDateTimeFromISO, Searcher, useModulesManager, useTranslations,
} from '@openimis/fe-core';
import { toDisplayTime } from '@openimis/fe-tasaf_common';

import {
  checkAllAccounts, exportAccountCheck, fetchAccountCheckAllPreview, fetchAccountChecks, fetchAccountCheckSummary,
  sendAccountCheck,
} from '../../actions';
import { DEFAULT_PAGE_SIZE, MODULE_NAME, ROWS_PER_PAGE_OPTIONS } from '../../constants';
import AccountCheckFilter from './AccountCheckFilter';
import AccountCheckUploadDialog from './AccountCheckUploadDialog';

const useStyles = makeStyles({
  table: {
    '&& table': { tableLayout: 'auto' },
    '&& table td:last-child': { whiteSpace: 'nowrap' },
  },
});

const CHANNEL_LABELS = { GEPG: 'GePG', TIPS: 'TIPS' };
const ALL_ACCOUNTS = 'ALL_ACCOUNTS';
const FINISHED = ['DONE', 'CANCELLED'];
const ANSWERED = ['VERIFIED', 'REVIEW', 'NAME_MISMATCH', 'NOT_FOUND', 'DORMANT', 'PROVIDER_ERROR', 'NO_ANSWER'];

const parse = (value) => {
  try { return (typeof value === 'string' ? JSON.parse(value || '{}') : value) || {}; } catch (e) { return {}; }
};

function CheckAllDialog({ preview, onClose, onStart }) {
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const problems = preview.problems || {};
  const ready = (c) => !problems[c];
  const [chosen, setChosen] = useState(ready(preview.channel) ? preview.channel
    : (Object.keys(CHANNEL_LABELS).find(ready) || preview.channel));
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{formatMessage('accountCheck.confirm.allTitle')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" gutterBottom>
          {formatMessageWithValues('accountCheck.confirm.allMessage', {
            count: (preview.count ?? 0).toLocaleString(),
            channel: CHANNEL_LABELS[chosen] || chosen || '-',
          })}
        </Typography>
        <RadioGroup value={chosen || ''} onChange={(e) => setChosen(e.target.value)}>
          {Object.entries(CHANNEL_LABELS).map(([code, label]) => (
            <FormControlLabel
              key={code}
              value={code}
              disabled={!ready(code)}
              control={<Radio color="primary" />}
              label={problems[code] ? `${label} (${problems[code]})` : label}
            />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{formatMessage('accountCheck.confirm.cancel')}</Button>
        <Button
          color="primary"
          variant="contained"
          disabled={!chosen || !ready(chosen)}
          onClick={() => onStart(chosen)}
        >
          {formatMessage('accountCheck.confirm.start')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function AccountCheckPanel() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [jobs, setJobs] = useState({ items: [], pageInfo: {}, totalCount: 0 });
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [reload, setReload] = useState(0);
  const [sending, setSending] = useState(null);
  const confirmed = useSelector((state) => state.core.confirmed);
  const [canCheckAll, setCanCheckAll] = useState(false);
  const [choosing, setChoosing] = useState(null);

  useEffect(() => {
    dispatch(fetchAccountCheckAllPreview()).then((r) => {
      setCanCheckAll(!!parse(r?.payload?.data?.accountCheckAllPreview).allowed);
    });
  }, []);

  useEffect(() => {
    if (!sending || confirmed === null) return;
    const { job, again, all } = sending;
    setSending(null);
    dispatch(clearConfirm(null));
    if (confirmed && all) {
      dispatch(checkAllAccounts(formatMessage('accountCheck.mutation.all'), job.channel))
        .then(() => setReload((k) => k + 1));
    } else if (confirmed) {
      const label = formatMessage(`accountCheck.mutation.${again ? 'again' : 'sendQueued'}`);
      dispatch(sendAccountCheck(job.uuid, label, again))
        .then(() => setReload((k) => k + 1));
    }
  }, [confirmed]);

  const checkAll = async () => {
    const response = await dispatch(fetchAccountCheckAllPreview());
    const preview = parse(response?.payload?.data?.accountCheckAllPreview);
    if (response?.error || !preview.allowed) {
      dispatch(coreAlert(formatMessage('accountCheck.allFailedTitle'), formatMessage('accountCheck.allFailed')));
      return;
    }
    setChoosing(preview);
  };

  const startCheckAll = (chosen) => {
    setChoosing(null);
    dispatch(checkAllAccounts(formatMessage('accountCheck.mutation.all'), chosen))
      .then(() => setReload((k) => k + 1));
  };

  const send = async (job, again = false) => {
    const response = await dispatch(fetchAccountCheckSummary(job.uuid));
    const summary = parse(response?.payload?.data?.accountCheckSummary);
    const allAgain = again && job.source === ALL_ACCOUNTS;
    const route = allAgain ? job.channel : (again ? summary.route : summary.channel);
    setSending({ job, again, all: allAgain });
    dispatch(coreConfirm(
      formatMessage(again ? 'accountCheck.confirm.againTitle' : 'accountCheck.confirm.title'),
      formatMessageWithValues(allAgain ? 'accountCheck.confirm.allAgainMessage'
        : (again ? 'accountCheck.confirm.againMessage' : 'accountCheck.confirm.message'), {
        count: again ? job.rowCount : job.validCount,
        file: job.fileName,
        channel: CHANNEL_LABELS[route] || route || '-',
      }),
    ));
  };

  const fetch = async (params) => {
    setFetching(true);
    const response = await dispatch(fetchAccountChecks(params));
    const data = response?.payload?.data?.accountCheckJob;
    setFetching(false);
    setError(response?.error ? response.payload : null);
    setJobs({
      items: (data?.edges || []).map((e) => e.node),
      pageInfo: data?.pageInfo || {},
      totalCount: data?.totalCount ?? 0,
    });
  };

  const download = async (job) => {
    const response = await dispatch(exportAccountCheck(job.uuid));
    const name = response?.payload?.data?.accountCheckExport;
    if (name) downloadExport(name, `${(job.fileName || 'account-check').replace(/\.csv$/i, '')}-results.csv`, 'csv')();
  };

  const progress = (job) => {
    const results = parse(job.results);
    const answered = ANSWERED.reduce((sum, key) => sum + (results[key] || 0), 0);
    return formatMessageWithValues('accountCheck.progress', {
      answered, valid: job.validCount, verified: results.VERIFIED || 0,
    });
  };

  const headers = () => [
    'accountCheck.col.file', 'accountCheck.col.uploadedBy', 'accountCheck.col.uploadedAt', 'accountCheck.col.rows',
    'accountCheck.col.channel', 'accountCheck.col.progress', 'accountCheck.col.status', '',
  ];
  const itemFormatters = () => [
    (job) => (job.source === ALL_ACCOUNTS ? formatMessage('accountCheck.allAccounts') : job.fileName || '-'),
    (job) => job.createdBy || '-',
    (job) => formatDateTimeFromISO(modulesManager, null, toDisplayTime(job.createdAt)) || '-',
    (job) => job.rowCount,
    (job) => CHANNEL_LABELS[job.channel] || '-',
    (job) => (['VALIDATED', 'BUILDING'].includes(job.status) ? '-' : progress(job)),
    (job) => formatMessageWithValues(`accountCheck.status.${job.status}`, {
      channel: CHANNEL_LABELS[job.channel] || CHANNEL_LABELS.GEPG,
    }),
    (job) => (
      <>
        {job.status === 'VALIDATED' && job.validCount > 0 && (
          <Tooltip title={formatMessage('accountCheck.sendRow')}>
            <IconButton size="small" onClick={() => send(job)}><SendIcon fontSize="small" /></IconButton>
          </Tooltip>
        )}
        {FINISHED.includes(job.status) && job.rowCount > 0 && (
          <Tooltip title={formatMessage('accountCheck.sendAgain')}>
            <IconButton size="small" onClick={() => send(job, true)}><ReplayIcon fontSize="small" /></IconButton>
          </Tooltip>
        )}
        <Tooltip title={formatMessage('accountCheck.download')}>
          <IconButton size="small" onClick={() => download(job)}><GetAppIcon fontSize="small" /></IconButton>
        </Tooltip>
      </>
    ),
  ];

  return (
    <div className={classes.table}>
      <Searcher
        key={reload}
        module={MODULE_NAME}
        FilterPane={AccountCheckFilter}
        fetch={fetch}
        items={jobs.items}
        itemsPageInfo={jobs.pageInfo}
        fetchingItems={fetching}
        fetchedItems={!fetching}
        errorItems={error}
        tableTitle={formatMessageWithValues('accountCheck.results', { totalCount: jobs.totalCount })}
        headers={headers}
        itemFormatters={itemFormatters}
        rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
        defaultPageSize={DEFAULT_PAGE_SIZE}
        defaultOrderBy="-createdAt"
        rowIdentifier={(job) => job.id}
        searcherActions={[
          { label: formatMessage('accountCheck.checkAll'), onClick: checkAll, authorized: canCheckAll },
          { label: formatMessage('accountCheck.upload'), onClick: () => setUploading(true), authorized: true },
        ]}
        searcherActionsPosition="top-right"
        enableActionButtons
      />
      {choosing && (
        <CheckAllDialog preview={choosing} onClose={() => setChoosing(null)} onStart={startCheckAll} />
      )}
      {uploading && (
        <AccountCheckUploadDialog
          onClose={(changed) => { setUploading(false); if (changed) setReload((k) => k + 1); }}
        />
      )}
    </div>
  );
}

export default AccountCheckPanel;
