import React, { useState, useEffect } from 'react';
import { connect } from 'react-redux';
import { useIntl } from 'react-intl';
import { bindActionCreators } from 'redux';

import {
  Box, Grid, Button, Typography, Divider, LinearProgress,
  Stepper, Step, StepButton, Radio, Collapse,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { alpha } from '@material-ui/core/styles/colorManipulator';
import PlaylistAddIcon from '@material-ui/icons/PlaylistAdd';
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import ExpandLessIcon from '@material-ui/icons/ExpandLess';

import {
  Block,
  ProgressOrError,
  useModulesManager,
  useTranslations,
} from '@openimis/fe-core';

import {
  MODULE_NAME,
  BATCH_TYPE_ALL,
} from '../../constants';
import { fetchWindowsToSign, fetchWindowPreview, submitWindowForSignoff } from '../../actions';
import GenerationChannelTable from './GenerationChannelTable';
import ReturnedDisbursements from './ReturnedDisbursements';
import WindowSignoffSummary from './WindowSignoffSummary';
import { mutationErrorText } from '../../utils/errors';

const MUTATION_SUCCESS = 2;

const useStyles = makeStyles((theme) => ({
  root: { padding: theme.spacing(2) },
  generateNote: { marginTop: theme.spacing(2) },
  stepperBar: { background: 'transparent', padding: theme.spacing(2, 0) },
  stepContent: { marginTop: theme.spacing(2) },
  divider: { margin: theme.spacing(2, 0) },
  actions: {
    marginTop: theme.spacing(3),
    display: 'flex',
    justifyContent: 'space-between',
    gap: theme.spacing(1),
  },
  reviewRow: { padding: theme.spacing(0.5, 0) },
  reviewLabel: { color: theme.palette.text.secondary },
  sectionTitle: { fontWeight: 600, margin: theme.spacing(2, 0, 1) },
  included: {
    padding: theme.spacing(1.5, 2), borderRadius: 10, fontWeight: 600,
    color: theme.palette.success.dark, backgroundColor: alpha(theme.palette.success.main, 0.08),
  },
  nothing: {
    padding: theme.spacing(1.5, 2), borderRadius: 10, fontWeight: 600,
    color: theme.palette.error.dark, backgroundColor: alpha(theme.palette.error.main, 0.06),
  },
  warning: {
    padding: theme.spacing(1.25, 2), borderRadius: 10, marginBottom: theme.spacing(1), fontSize: '0.875rem',
    color: theme.palette.warning.dark, backgroundColor: alpha(theme.palette.warning.main, 0.1),
  },
  reasonRow: { display: 'flex', justifyContent: 'space-between', maxWidth: 520, padding: theme.spacing(0.5, 0) },
  reasonHint: { color: theme.palette.text.secondary, fontSize: '0.8rem' },
  infoLine: { color: theme.palette.grey[600], fontSize: '0.8125rem', marginTop: theme.spacing(2) },
  payrollRow: { cursor: 'pointer' },
  numberCell: { textAlign: 'right', whiteSpace: 'nowrap' },
  notReady: { marginTop: theme.spacing(2) },
  outcome: { marginTop: theme.spacing(2) },
}));

// Households nobody will pay until someone fixes their account, vs. ones simply not in this batch.
const ATTENTION_REASONS = ['NOT_VERIFIED', 'PRE_AUDIT_NOT_PASSED', 'INVALID_MOBILE_NUMBER', 'NO_P3_HHID', 'NO_ACCOUNT'];
const INFO_REASONS = ['OTHER_FSP', 'OTHER_CHANNEL', 'ALREADY_ON_PAYLIST', 'UNAPPLIED_RESEND', 'PAA_REVIEW'];
const money = (v) => `TZS ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function PaymentGenerationStepper({
  fetchWindowsToSign,
  fetchWindowPreview,
  submitWindowForSignoff,
  generationPreview,
  fetchingGenerationPreview,
  errorGenerationPreview,
}) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const intl = useIntl();
  const serverText = (key) => intl.formatMessage({ id: key, defaultMessage: key });

  const [activeStep, setActiveStep] = useState(0);
  const [windowId, setWindowId] = useState(null);
  const [windows, setWindows] = useState(null);
  const [windowsError, setWindowsError] = useState(null);
  const [showWaiting, setShowWaiting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadWindows = () => {
    setWindows(null);
    setWindowsError(null);
    fetchWindowsToSign().then((r) => {
      if (r.error) setWindowsError(formatMessage('generation.payroll.loadFailed'));
      setWindows(r.data || []);
    });
  };
  useEffect(loadWindows, []);

  const selected = (windows || []).find((w) => w.payment_cycle_id === windowId) || null;

  const steps = [
    formatMessage('generation.step.window'),
    formatMessage('generation.step.review'),
    formatMessage('generation.step.submit'),
  ];

  useEffect(() => {
    if (activeStep === 1 && windowId) fetchWindowPreview(windowId, BATCH_TYPE_ALL);
  }, [activeStep]);

  const canLeaveStep = (step) => {
    if (step === 0) return !!selected && !selected.blocked;
    if (step === 1) return !fetchingGenerationPreview && !!generationPreview?.success && generationPreview.included > 0;
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setOutcome(null);
    const log = await submitWindowForSignoff(windowId, formatMessageWithValues(
      'mutation.submitWindowLabel', { window: selected?.code || '' },
    ));
    setSubmitting(false);
    if (log?.status === MUTATION_SUCCESS) {
      setOutcome({ ok: true, text: formatMessageWithValues('generation.submit.done', { window: selected?.code || '' }) });
      setActiveStep(0);
      loadWindows();
    } else {
      const text = mutationErrorText(log?.error);
      setOutcome({ ok: false, text: text ? serverText(text) : formatMessage('generation.submit.failed') });
    }
    setRefreshKey((k) => k + 1);
  };

  const ready = (windows || []).filter((w) => w.ready > 0);
  const waiting = (windows || []).filter((w) => !w.ready);
  const count = (v) => Number(v || 0).toLocaleString();

  const channels = (generationPreview?.channels || []).filter((c) => c.included > 0);

  const reviewRow = (labelKey, value) => (
    <Grid container className={classes.reviewRow}>
      <Grid item xs={4}><Typography variant="body2" className={classes.reviewLabel}>{formatMessage(labelKey)}</Typography></Grid>
      <Grid item xs={8}><Typography variant="body2">{value || '-'}</Typography></Grid>
    </Grid>
  );

  return (
    <Box className={classes.root}>
      <Stepper activeStep={activeStep} alternativeLabel className={classes.stepperBar}>
        {steps.map((label, index) => (
          <Step key={label}>
            <StepButton disabled={index >= activeStep || submitting} onClick={() => setActiveStep(index)}>
              {label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <div className={classes.stepContent}>
        {activeStep === 0 && (
          <Block title={formatMessage('generation.step.window')} titleVariant="h6">
            <ProgressOrError progress={windows === null} error={windowsError} />
            {windows !== null && !windowsError && !ready.length && (
              <Typography variant="body2" color="textSecondary">{formatMessage('generation.window.none')}</Typography>
            )}
            {!!ready.length && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                    <TableCell>{formatMessage('generation.window.col.payrolls')}</TableCell>
                    <TableCell>{formatMessage('generation.window.col.next')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.ready')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.left')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.amount')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ready.map((w) => (
                    <TableRow
                      key={w.payment_cycle_id}
                      hover
                      selected={w.payment_cycle_id === windowId}
                      className={classes.payrollRow}
                      onClick={() => setWindowId(w.payment_cycle_id)}
                    >
                      <TableCell padding="checkbox">
                        <Radio color="primary" size="small" checked={w.payment_cycle_id === windowId} />
                      </TableCell>
                      <TableCell>{w.code}</TableCell>
                      <TableCell>{w.payrolls.map((p) => p.name).join(', ')}</TableCell>
                      <TableCell>
                        {w.blocked ? serverText(w.blocked) : formatMessage(`window.kind.${w.next}`)}
                      </TableCell>
                      <TableCell className={classes.numberCell}>{count(w.ready)}</TableCell>
                      <TableCell className={classes.numberCell}>{count(w.payees_left)}</TableCell>
                      <TableCell className={classes.numberCell}>{count(w.amount_left)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!!waiting.length && (
              <div className={classes.notReady}>
                <Button
                  size="small"
                  color="primary"
                  onClick={() => setShowWaiting((v) => !v)}
                  endIcon={showWaiting ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                >
                  {formatMessageWithValues('generation.window.notReady', { count: waiting.length })}
                </Button>
                <Collapse in={showWaiting}>
                  <Typography variant="body2" color="textSecondary">
                    {formatMessage('generation.payroll.waiting')}
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                        <TableCell>{formatMessage('generation.window.col.payrolls')}</TableCell>
                        <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.left')}</TableCell>
                        <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.amount')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {waiting.map((w) => (
                        <TableRow key={w.payment_cycle_id}>
                          <TableCell>{w.code}</TableCell>
                          <TableCell>{w.payrolls.map((p) => p.name).join(', ')}</TableCell>
                          <TableCell className={classes.numberCell}>{count(w.payees_left)}</TableCell>
                          <TableCell className={classes.numberCell}>{count(w.amount_left)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Collapse>
              </div>
            )}
            <WindowSignoffSummary paymentCycleId={windowId} refreshKey={refreshKey} />
          </Block>
        )}

        {activeStep === 1 && (
          <Block title={formatMessage('generation.step.review')} titleVariant="h6">
            {reviewRow('generation.review.cycle', selected?.code)}
            {reviewRow('generation.window.col.payrolls', selected?.payrolls.map((p) => p.name).join(', '))}
            {reviewRow('generation.window.col.next', selected?.next && formatMessage(`window.kind.${selected.next}`))}
            <Divider className={classes.divider} />
            {fetchingGenerationPreview && <LinearProgress />}
            {!!errorGenerationPreview && (
              <Typography color="error">{formatMessage(errorGenerationPreview.detail || errorGenerationPreview.message || '')}</Typography>
            )}
            {generationPreview && !generationPreview.success && (
              <div className={classes.nothing}>{formatMessage(generationPreview.error || 'generation.preview.failed')}</div>
            )}
            {generationPreview?.success && (
              <>
                {generationPreview.included > 0 ? (
                  <div className={classes.included}>
                    {formatMessageWithValues('generation.preview.included', {
                      count: generationPreview.included, amount: money(generationPreview.gross_total),
                    })}
                  </div>
                ) : (
                  <div className={classes.nothing}>{formatMessage('generation.preview.nothing')}</div>
                )}

                {(generationPreview.warnings || []).length > 0 && (
                  <>
                    <Typography variant="body2" className={classes.sectionTitle}>{formatMessage('generation.preview.warnings')}</Typography>
                    {generationPreview.warnings.map((w) => (
                      <div key={`${w.code}-${w.fsp_code}`} className={classes.warning}>
                        {formatMessageWithValues(
                          w.code === 'FSP_MISSING_MUSE_DETAILS' && w.awaiting_muse
                            ? 'generation.preview.warning.AWAITING_MUSE' : `generation.preview.warning.${w.code}`,
                          { fsp: w.fsp_code, count: w.payments },
                        )}
                      </div>
                    ))}
                  </>
                )}

                {channels.map((c) => <GenerationChannelTable key={c.batch_type} channel={c} />)}

                {ATTENTION_REASONS.some((r) => generationPreview.excluded?.[r]) && (
                  <>
                    <Typography variant="body2" className={classes.sectionTitle}>
                      {formatMessageWithValues('generation.preview.attention', {
                        count: ATTENTION_REASONS.reduce((n, r) => n + (generationPreview.excluded[r] || 0), 0),
                      })}
                    </Typography>
                    {ATTENTION_REASONS.filter((r) => generationPreview.excluded[r]).map((r) => (
                      <div key={r} className={classes.reasonRow}>
                        <div>
                          <Typography variant="body2">{formatMessage(`generation.preview.reason.${r}`)}</Typography>
                          <Typography className={classes.reasonHint}>{formatMessage(`generation.preview.reason.${r}.hint`)}</Typography>
                        </div>
                        <Typography variant="body2">{generationPreview.excluded[r]}</Typography>
                      </div>
                    ))}
                  </>
                )}

                {INFO_REASONS.some((r) => generationPreview.excluded?.[r]) && (
                  <Typography className={classes.infoLine}>
                    {formatMessage('generation.preview.notInBatch')}
                    {' '}
                    {INFO_REASONS.filter((r) => generationPreview.excluded[r])
                      .map((r) => formatMessageWithValues(`generation.preview.info.${r}`, { count: generationPreview.excluded[r] }))
                      .join(' · ')}
                  </Typography>
                )}
              </>
            )}
          </Block>
        )}

        {activeStep === 2 && (
          <Block title={formatMessage('generation.step.submit')} titleVariant="h6">
            {reviewRow('generation.review.cycle', selected?.code)}
            {channels.map((c) => reviewRow(`paylist.batchType.${c.batch_type}`, formatMessageWithValues(
              'generation.generate.channel', { count: c.included, fsps: c.rows.length },
            )))}
            <Typography variant="body2" color="textSecondary" className={classes.generateNote}>
              {formatMessage('generation.submit.note')}
            </Typography>
          </Block>
        )}
      </div>

      <div className={classes.actions}>
        <Button
          disabled={activeStep === 0 || submitting}
          onClick={() => setActiveStep((s) => s - 1)}
        >
          {formatMessage('button.back')}
        </Button>
        {activeStep < steps.length - 1 ? (
          <Button
            variant="contained"
            color="primary"
            disabled={!canLeaveStep(activeStep)}
            onClick={() => setActiveStep((s) => s + 1)}
          >
            {formatMessage('button.next')}
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            startIcon={<PlaylistAddIcon />}
            disabled={!selected || !channels.length || submitting}
            onClick={handleSubmit}
          >
            {formatMessage('button.submitForSignoff')}
          </Button>
        )}
      </div>
      {submitting && <LinearProgress className={classes.outcome} />}
      {!!outcome && (
        <div className={`${classes.outcome} ${outcome.ok ? classes.included : classes.nothing}`}>{outcome.text}</div>
      )}
      <ReturnedDisbursements onChanged={loadWindows} />
    </Box>
  );
}

const mapStateToProps = (state) => ({
  generationPreview: state.tasafPayment.generationPreview,
  fetchingGenerationPreview: state.tasafPayment.fetchingGenerationPreview,
  errorGenerationPreview: state.tasafPayment.errorGenerationPreview,
});

const mapDispatchToProps = (dispatch) => bindActionCreators(
  { fetchWindowsToSign, fetchWindowPreview, submitWindowForSignoff }, dispatch,
);

export default connect(mapStateToProps, mapDispatchToProps)(PaymentGenerationStepper);
