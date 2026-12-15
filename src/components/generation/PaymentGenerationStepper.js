import React, {
  useState, useEffect, useRef,
} from 'react';
import { connect } from 'react-redux';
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
  journalize,
} from '@openimis/fe-core';

import {
  MODULE_NAME,
  BATCH_TYPE_ALL,
} from '../../constants';
import { fetchPayrollsToGenerate, generatePaylist, fetchGenerationPreview } from '../../actions';
import GenerationChannelTable from './GenerationChannelTable';
import ReturnedDisbursements from './ReturnedDisbursements';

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
}));

// Households nobody will pay until someone fixes their account, vs. ones simply not in this batch.
const ATTENTION_REASONS = ['NOT_VERIFIED', 'PRE_AUDIT_NOT_PASSED', 'INVALID_MOBILE_NUMBER', 'NO_P3_HHID', 'NO_ACCOUNT'];
const INFO_REASONS = ['OTHER_FSP', 'OTHER_CHANNEL', 'ALREADY_ON_PAYLIST', 'UNAPPLIED_RESEND', 'PAA_REVIEW'];
const money = (v) => `TZS ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function PaymentGenerationStepper({
  fetchPayrollsToGenerate,
  generatePaylist,
  fetchGenerationPreview,
  generationPreview,
  fetchingGenerationPreview,
  errorGenerationPreview,
  submittingMutation,
  mutation,
  journalize,
}) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const prevSubmittingRef = useRef();

  const [activeStep, setActiveStep] = useState(0);
  const [payrollUuid, setPayrollUuid] = useState(null);
  const [payrolls, setPayrolls] = useState(null);
  const [payrollsError, setPayrollsError] = useState(null);
  const [showWaiting, setShowWaiting] = useState(false);

  const loadPayrolls = () => {
    setPayrolls(null);
    setPayrollsError(null);
    fetchPayrollsToGenerate().then((r) => {
      const raw = r?.payload?.data?.payrollsToGenerate;
      if (r?.error || raw === undefined || raw === null) {
        setPayrollsError(formatMessage('generation.payroll.loadFailed'));
        setPayrolls([]);
        return;
      }
      try {
        setPayrolls((typeof raw === 'string' ? JSON.parse(raw) : raw) || []);
      } catch (e) {
        setPayrollsError(formatMessage('generation.payroll.loadFailed'));
        setPayrolls([]);
      }
    });
  };
  useEffect(loadPayrolls, []);

  useEffect(() => {
    if (prevSubmittingRef.current && !submittingMutation) {
      journalize(mutation);
      setActiveStep(0);
      setPayrollUuid(null);
      loadPayrolls();
    }
  }, [submittingMutation]);
  useEffect(() => { prevSubmittingRef.current = submittingMutation; });

  const selectedPayroll = (payrolls || []).find((p) => p.id === payrollUuid) || null;

  const steps = [
    formatMessage('generation.step.payroll'),
    formatMessage('generation.step.review'),
    formatMessage('generation.step.generate'),
  ];

  useEffect(() => {
    if (activeStep === 1 && payrollUuid) fetchGenerationPreview(payrollUuid, BATCH_TYPE_ALL);
  }, [activeStep]);

  const canLeaveStep = (step) => {
    if (step === 0) return !!payrollUuid;
    if (step === 1) return !fetchingGenerationPreview && !!generationPreview?.success && generationPreview.included > 0;
    return true;
  };


  const handleGenerate = () => {
    const paymentCycleUuid = selectedPayroll?.payment_cycle_id || null;
    generatePaylist(
      payrollUuid,
      BATCH_TYPE_ALL,
      paymentCycleUuid,
      null,
      formatMessage('mutation.generatePaylistLabel'),
    );
  };

  // The window often carries the payroll's own name; show it only when it adds something.
  const windowOf = (p) => (p.payment_cycle_code && p.payment_cycle_code !== p.name ? p.payment_cycle_code : '-');
  const ready = (payrolls || []).filter((p) => p.ready > 0);
  const waiting = (payrolls || []).filter((p) => !p.ready);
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
            <StepButton disabled={index >= activeStep || submittingMutation} onClick={() => setActiveStep(index)}>
              {label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <div className={classes.stepContent}>
        {activeStep === 0 && (
          <Block title={formatMessage('generation.step.payroll')} titleVariant="h6">
            <ProgressOrError progress={payrolls === null} error={payrollsError} />
            {payrolls !== null && !payrollsError && !ready.length && (
              <Typography variant="body2" color="textSecondary">{formatMessage('generation.payroll.none')}</Typography>
            )}
            {!!ready.length && (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>{formatMessage('generation.payroll.col.payroll')}</TableCell>
                    <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                    <TableCell>{formatMessage('generation.payroll.col.channel')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.ready')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.left')}</TableCell>
                    <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.amount')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ready.map((p) => (
                    <TableRow
                      key={p.id}
                      hover
                      selected={p.id === payrollUuid}
                      className={classes.payrollRow}
                      onClick={() => setPayrollUuid(p.id)}
                    >
                      <TableCell padding="checkbox">
                        <Radio color="primary" size="small" checked={p.id === payrollUuid} />
                      </TableCell>
                      <TableCell>{p.name}</TableCell>
                      <TableCell>{windowOf(p)}</TableCell>
                      <TableCell>{p.channel || '-'}</TableCell>
                      <TableCell className={classes.numberCell}>{count(p.ready)}</TableCell>
                      <TableCell className={classes.numberCell}>{count(p.payees_left)}</TableCell>
                      <TableCell className={classes.numberCell}>{count(p.amount_left)}</TableCell>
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
                  {formatMessageWithValues('generation.payroll.notReady', { count: waiting.length })}
                </Button>
                <Collapse in={showWaiting}>
                  <Typography variant="body2" color="textSecondary">
                    {formatMessage('generation.payroll.waiting')}
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{formatMessage('generation.payroll.col.payroll')}</TableCell>
                        <TableCell>{formatMessage('generation.payroll.col.window')}</TableCell>
                        <TableCell>{formatMessage('generation.payroll.col.channel')}</TableCell>
                        <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.left')}</TableCell>
                        <TableCell className={classes.numberCell}>{formatMessage('generation.payroll.col.amount')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {waiting.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell>{p.name}</TableCell>
                          <TableCell>{windowOf(p)}</TableCell>
                          <TableCell>{p.channel || '-'}</TableCell>
                          <TableCell className={classes.numberCell}>{count(p.payees_left)}</TableCell>
                          <TableCell className={classes.numberCell}>{count(p.amount_left)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Collapse>
              </div>
            )}
          </Block>
        )}

        {activeStep === 1 && (
          <Block title={formatMessage('generation.step.review')} titleVariant="h6">
            {reviewRow('generation.payroll', selectedPayroll?.name)}
            {reviewRow('generation.review.cycle', selectedPayroll?.payment_cycle_code)}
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
          <Block title={formatMessage('generation.step.generate')} titleVariant="h6">
            {reviewRow('generation.payroll', selectedPayroll?.name)}
            {channels.map((c) => reviewRow(`paylist.batchType.${c.batch_type}`, formatMessageWithValues(
              'generation.generate.channel', { count: c.included, fsps: c.rows.length },
            )))}
            <Typography variant="body2" color="textSecondary" className={classes.generateNote}>
              {formatMessage('generation.generate.note')}
            </Typography>
          </Block>
        )}
      </div>

      <div className={classes.actions}>
        <Button
          disabled={activeStep === 0 || submittingMutation}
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
            disabled={!payrollUuid || !channels.length || submittingMutation}
            onClick={handleGenerate}
          >
            {formatMessage('button.generatePaylist')}
          </Button>
        )}
      </div>
      <ReturnedDisbursements onChanged={loadPayrolls} />
    </Box>
  );
}

const mapStateToProps = (state) => ({
  submittingMutation: state.tasafPayment.submittingMutation,
  mutation: state.tasafPayment.mutation,
  generationPreview: state.tasafPayment.generationPreview,
  fetchingGenerationPreview: state.tasafPayment.fetchingGenerationPreview,
  errorGenerationPreview: state.tasafPayment.errorGenerationPreview,
});

const mapDispatchToProps = (dispatch) => bindActionCreators(
  { fetchPayrollsToGenerate, generatePaylist, fetchGenerationPreview, journalize }, dispatch,
);

export default connect(mapStateToProps, mapDispatchToProps)(PaymentGenerationStepper);
