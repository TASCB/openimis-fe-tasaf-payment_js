import React, { useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Radio, TextField,
  Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import AttachFileIcon from '@material-ui/icons/AttachFile';
import CloseIcon from '@material-ui/icons/Close';
import Alert from '@material-ui/lab/Alert';
import { baseApiUrl, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME, RIGHT_PRE_AUDIT_ANSWER, RIGHT_PRE_AUDIT_SEND } from '../../constants';

const FINDINGS_URL = '/tasaf_payment/pre_audit/findings/';
export const attachmentUrl = (id) => `${baseApiUrl}/tasaf_payment/pre_audit/attachment/${id}/`;
const ACCEPT = '.pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv,.docx,.doc';
const MAX_FILES = 5;

export const OPEN_STATUSES = ['WITH_PCT', 'CORRECTED', 'SENT_BACK'];
const STATUS_COLOURS = {
  WITH_PCT: 'default', SENT_BACK: 'secondary', CORRECTED: 'primary', ACCEPTED: 'primary', EXCLUDED: 'secondary',
};

const useStyles = makeStyles((theme) => ({
  files: { margin: theme.spacing(1, 0) },
  file: { display: 'flex', alignItems: 'center', gap: theme.spacing(1) },
  hint: { color: theme.palette.text.secondary },
}));

export function useFindingRights() {
  const rights = useSelector((s) => s.core?.user?.i_user?.rights ?? []);
  return { canSend: rights.includes(RIGHT_PRE_AUDIT_SEND), canAnswer: rights.includes(RIGHT_PRE_AUDIT_ANSWER) };
}

export async function postFindings(fields, files) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, typeof v === 'string' ? v : JSON.stringify(v)));
  files.forEach((f) => form.append('files', f));
  const response = await fetch(`${baseApiUrl}${FINDINGS_URL}`, { method: 'POST', body: form, credentials: 'same-origin' });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.success) throw new Error(body.error || body.detail || 'failed');
  return body;
}

export const bullet = (isSelected) => (row) => (
  <Radio color="primary" size="small" checked={isSelected(row)} tabIndex={-1} />
);

export function FindingStatus({ status }) {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  if (!status) return null;
  return (
    <Chip
      size="small"
      variant="outlined"
      color={STATUS_COLOURS[status] || 'default'}
      label={formatMessage(`preAudit.finding.status.${status}`)}
    />
  );
}

function FilePicker({ files, onChange, t }) {
  const classes = useStyles();
  const input = useRef(null);
  return (
    <div className={classes.files}>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(e) => { onChange([...files, ...e.target.files].slice(0, MAX_FILES)); e.target.value = ''; }}
      />
      <Button startIcon={<AttachFileIcon />} color="primary" disabled={files.length >= MAX_FILES}
        onClick={() => input.current.click()}
      >
        {t('attach')}
      </Button>
      <Typography variant="caption" className={classes.hint}>{t('attachHint')}</Typography>
      {files.map((f, i) => (
        <div key={`${f.name}-${i}`} className={classes.file}>
          <Typography variant="body2">{f.name}</Typography>
          <IconButton size="small" onClick={() => onChange(files.filter((_, j) => j !== i))}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      ))}
    </div>
  );
}

export function FindingActionDialog({
  action, count, fields, onClose,
}) {
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const t = (key) => formatMessage(`preAudit.finding.${key}`);
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const needsNote = action !== 'ACCEPTED';
  const needsFiles = action === 'CORRECTED';
  const ready = (!needsNote || note.trim()) && (!needsFiles || files.length);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      onClose(await postFindings({ ...fields, action, note }, files));
    } catch (e) {
      setError(e.message === 'failed' ? t('failed') : e.message);
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={() => !busy && onClose(false)} maxWidth="sm" fullWidth>
      <DialogTitle>{formatMessageWithValues(`preAudit.finding.action.${action}.title`, { count })}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" gutterBottom>{t(`action.${action}.help`)}</Typography>
        <TextField
          fullWidth
          multiline
          rows={3}
          variant="outlined"
          label={t(needsNote ? 'noteRequired' : 'note')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <FilePicker files={files} onChange={setFiles} t={(k) => t(k === 'attach' && needsFiles ? 'attachEvidence' : k)} />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => onClose(false)} disabled={busy}>{t('cancel')}</Button>
        <Button color="primary" variant="contained" disabled={!ready || busy} onClick={submit}>
          {busy ? <CircularProgress size={20} /> : t(`action.${action}.button`)}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
