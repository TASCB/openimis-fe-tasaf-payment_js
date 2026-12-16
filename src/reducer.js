/* eslint-disable default-param-last */

import {
  dispatchMutationErr,
  dispatchMutationReq,
  dispatchMutationResp,
  formatGraphQLError,
  formatServerError,
  pageInfo,
  parseData,
  decodeId,
} from '@openimis/fe-core';
import { CLEAR, ERROR, REQUEST, SUCCESS } from './utils/action-type';
import { VERIFICATION_STATUS_BY_CODE } from './constants';

const mutationResp = (state, service, action) => (action.payload?.data?.[service]
  ? dispatchMutationResp(state, service, action)
  : { ...state, submittingMutation: false });

const normalizeVerificationStatus = (status) => {
  if (status === null || status === undefined || status === '') return status;
  const code = typeof status === 'string' && /^A_\d+$/.test(status)
    ? Number(status.slice(2))
    : status;
  return VERIFICATION_STATUS_BY_CODE[code] ?? code;
};

export const ACTION_TYPE = {
  MUTATION: 'TASAF_PAYMENT_MUTATION',
  // Account CRUD
  CREATE_PAYMENT_ACCOUNT:   'TASAF_PAYMENT_MUTATION_CREATE_ACCOUNT',
  UPDATE_PAYMENT_ACCOUNT:   'TASAF_PAYMENT_MUTATION_UPDATE_ACCOUNT',
  DELETE_PAYMENT_ACCOUNT:   'TASAF_PAYMENT_MUTATION_DELETE_ACCOUNT',
  // Verification
  RUN_VERIFICATION:         'TASAF_PAYMENT_MUTATION_RUN_VERIFICATION',
  RUN_BATCH_VERIFICATION:   'TASAF_PAYMENT_MUTATION_RUN_BATCH_VERIFICATION',
  RUN_BATCH_PRE_AUDIT:      'TASAF_PAYMENT_MUTATION_RUN_BATCH_PRE_AUDIT',
  APPROVE_ACCOUNTS:         'TASAF_PAYMENT_MUTATION_APPROVE_ACCOUNTS',
  REVIEW_ACCOUNT:           'TASAF_PAYMENT_REVIEW_ACCOUNT',
  // Pre-audit
  RUN_PRE_AUDIT:            'TASAF_PAYMENT_MUTATION_RUN_PRE_AUDIT',
  // Paylist
  GENERATE_PAYLIST:         'TASAF_PAYMENT_MUTATION_GENERATE_PAYLIST',
  APPROVE_PAYLIST:          'TASAF_PAYMENT_MUTATION_APPROVE_PAYLIST',
  SUBMIT_PAYLIST:           'TASAF_PAYMENT_MUTATION_SUBMIT_PAYLIST',
  // Queries
  VERIFICATION_PREVIEW:           'TASAF_PAYMENT_VERIFICATION_PREVIEW',
  MUSE_PAYLIST_PREVIEW:           'TASAF_PAYMENT_MUSE_PAYLIST_PREVIEW',
  GENERATION_PREVIEW:             'TASAF_PAYMENT_GENERATION_PREVIEW',
  PAYROLLS_TO_GENERATE:           'TASAF_PAYMENT_PAYROLLS_TO_GENERATE',
  DISBURSEMENT_REPORT:            'TASAF_PAYMENT_DISBURSEMENT_REPORT',
  DISBURSEMENT_EXPORT:            'TASAF_PAYMENT_DISBURSEMENT_EXPORT',
  ACCOUNT_CHECK_ALL_COUNT:        'TASAF_PAYMENT_ACCOUNT_CHECK_ALL_COUNT',
  RETURNED_DISBURSEMENTS:         'TASAF_PAYMENT_RETURNED_DISBURSEMENTS',
  DISBURSEMENT_PAYEES:            'TASAF_PAYMENT_DISBURSEMENT_PAYEES',
  DISBURSEMENT_FLAGGED:           'TASAF_PAYMENT_DISBURSEMENT_FLAGGED',
  DISBURSEMENT_ACTION:            'TASAF_PAYMENT_DISBURSEMENT_ACTION',
  CYCLE_CLOSURES:                 'TASAF_PAYMENT_CYCLE_CLOSURES',
  CYCLE_CLOSURE:                  'TASAF_PAYMENT_CYCLE_CLOSURE',
  CYCLE_CLOSURE_ACTION:           'TASAF_PAYMENT_CYCLE_CLOSURE_ACTION',
  PAA_REVIEW_CYCLES:              'TASAF_PAYMENT_PAA_REVIEW_CYCLES',
  PAA_REVIEWS:                    'TASAF_PAYMENT_PAA_REVIEWS',
  PAA_REVIEW_ACTION:              'TASAF_PAYMENT_PAA_REVIEW_ACTION',
  AUDIT_REPORT:                   'TASAF_PAYMENT_AUDIT_REPORT',
  AREA_REPORT:                    'TASAF_PAYMENT_AREA_REPORT',
  SEARCH_PAYMENT_ACCOUNTS:        'TASAF_PAYMENT_ACCOUNTS',
  GET_PAYMENT_ACCOUNT:            'TASAF_PAYMENT_GET_ACCOUNT',
  SEARCH_MUSE_VERIFICATION_RECORDS: 'TASAF_PAYMENT_MUSE_VERIFICATION_RECORDS',
  SEARCH_PAYLISTS:                'TASAF_PAYMENT_PAYLISTS',
  SEARCH_PAYLIST_ITEMS:           'TASAF_PAYMENT_PAYLIST_ITEMS',
  SEARCH_UNAPPLIED_ITEMS:         'TASAF_PAYMENT_UNAPPLIED_ITEMS',
  SEARCH_RETURN_FEEDBACK:         'TASAF_PAYMENT_RETURN_FEEDBACK',
  SEARCH_WITHDRAWAL_CHARGES:      'TASAF_PAYMENT_WITHDRAWAL_CHARGES',
  SEARCH_FSP_MAPPINGS:            'TASAF_PAYMENT_FSP_MAPPINGS',
  FETCH_FSP_PROVIDERS:            'TASAF_PAYMENT_FSP_PROVIDERS',
  FETCH_MUSE_SETTINGS:            'TASAF_PAYMENT_MUSE_SETTINGS',
  SAVE_FSP_PROFILE:               'TASAF_PAYMENT_SAVE_FSP_PROFILE',
  DELETE_FSP:                     'TASAF_PAYMENT_DELETE_FSP',
  SAVE_MUSE_SETTINGS:             'TASAF_PAYMENT_SAVE_MUSE_SETTINGS',
  FETCH_MUSE_CHANGES:             'TASAF_PAYMENT_MUSE_CHANGES',
  MUSE_CHANGE_DECISION:           'TASAF_PAYMENT_MUSE_CHANGE_DECISION',
  FETCH_GEPG_SETTINGS:            'TASAF_PAYMENT_GEPG_SETTINGS',
  FETCH_GEPG_CHANGES:             'TASAF_PAYMENT_GEPG_CHANGES',
  SAVE_GEPG_SETTINGS:             'TASAF_PAYMENT_SAVE_GEPG_SETTINGS',
  FETCH_GEPG_REQUESTS:            'TASAF_PAYMENT_GEPG_REQUESTS',
  FETCH_GEPG_ITEMS:               'TASAF_PAYMENT_GEPG_ITEMS',
  EXPORT_GEPG_ITEMS:              'TASAF_PAYMENT_EXPORT_GEPG_ITEMS',
  RESEND_GEPG_VERIFICATION:       'TASAF_PAYMENT_RESEND_GEPG_VERIFICATION',
  RELEASE_GEPG_VERIFICATION:      'TASAF_PAYMENT_RELEASE_GEPG_VERIFICATION',
  FETCH_TIPS_SETTINGS:            'TASAF_PAYMENT_TIPS_SETTINGS',
  FETCH_TIPS_CHANGES:             'TASAF_PAYMENT_TIPS_CHANGES',
  SAVE_TIPS_SETTINGS:             'TASAF_PAYMENT_SAVE_TIPS_SETTINGS',
  FETCH_TIPS_REQUESTS:            'TASAF_PAYMENT_TIPS_REQUESTS',
  FETCH_TIPS_ITEMS:               'TASAF_PAYMENT_TIPS_ITEMS',
  RESEND_TIPS_LOOKUP:             'TASAF_PAYMENT_RESEND_TIPS_LOOKUP',
  RELEASE_TIPS_LOOKUP:            'TASAF_PAYMENT_RELEASE_TIPS_LOOKUP',
  DECIDE_UNAPPLIED:               'TASAF_PAYMENT_DECIDE_UNAPPLIED',
  DECIDE_UNAPPLIED_BULK:          'TASAF_PAYMENT_DECIDE_UNAPPLIED_BULK',
  UNAPPLIED_BULK_PREVIEW:         'TASAF_PAYMENT_UNAPPLIED_BULK_PREVIEW',
  UNAPPLIED_BULK_OUTCOME:         'TASAF_PAYMENT_UNAPPLIED_BULK_OUTCOME',
  UNAPPLIED_OVERDUE:              'TASAF_PAYMENT_UNAPPLIED_OVERDUE',
  SEARCH_ACCOUNT_CHECKS:          'TASAF_PAYMENT_ACCOUNT_CHECKS',
  ACCOUNT_CHECK_SUMMARY:          'TASAF_PAYMENT_ACCOUNT_CHECK_SUMMARY',
  EXPORT_ACCOUNT_CHECK:           'TASAF_PAYMENT_EXPORT_ACCOUNT_CHECK',
  SEND_ACCOUNT_CHECK:             'TASAF_PAYMENT_SEND_ACCOUNT_CHECK',
  UNAPPLIED_WITHDRAWALS_PENDING:  'TASAF_PAYMENT_UNAPPLIED_WITHDRAWALS_PENDING',
  UNAPPLIED_RESEND_PREVIEW:       'TASAF_PAYMENT_UNAPPLIED_RESEND_PREVIEW',
  CREATE_UNAPPLIED_RESENDS:       'TASAF_PAYMENT_CREATE_UNAPPLIED_RESENDS',
  SEND_UNAPPLIED_WITHDRAWALS:     'TASAF_PAYMENT_SEND_UNAPPLIED_WITHDRAWALS',
  UNAPPLIED_RECONCILIATION:       'TASAF_PAYMENT_UNAPPLIED_RECONCILIATION',
  EXPORT_UNAPPLIED_RECONCILIATION: 'TASAF_PAYMENT_EXPORT_UNAPPLIED_RECONCILIATION',
  FETCH_FSP_BAND_SET:             'TASAF_PAYMENT_FSP_BAND_SET',
  SEARCH_PAYROLLS:                'TASAF_PAYMENT_PAYROLLS',
  GET_PAYLIST_EXPORT:             'TASAF_PAYMENT_PAYLIST_EXPORT',
  GET_PAYLIST_HEADER:             'TASAF_PAYMENT_PAYLIST_HEADER',
  PAYLIST_ACTION:                 'TASAF_PAYMENT_PAYLIST_ACTION',
  PAYLIST_ACTION_SEND:            'TASAF_PAYMENT_PAYLIST_ACTION_SEND',
  PAYLIST_ACTION_LOG:             'TASAF_PAYMENT_PAYLIST_ACTION_LOG',
  VERIFICATION_OUTCOME:           'TASAF_PAYMENT_VERIFICATION_OUTCOME',
  PRE_AUDIT_OUTCOME:              'TASAF_PAYMENT_PRE_AUDIT_OUTCOME',
  PAYLIST_MUSE_LOG:               'TASAF_PAYMENT_PAYLIST_MUSE_LOG',
  PAYLIST_FSP_OPTIONS:            'TASAF_PAYMENT_PAYLIST_FSP_OPTIONS',
  EXPORT_PAYLIST_ITEMS:           'TASAF_PAYMENT_EXPORT_PAYLIST_ITEMS',
  PAYLIST_BENEFIT_BREAKDOWN:      'TASAF_PAYMENT_PAYLIST_BENEFIT_BREAKDOWN',
  EXPORT_PAYLIST_BENEFIT_BREAKDOWN: 'TASAF_PAYMENT_EXPORT_PAYLIST_BENEFIT_BREAKDOWN',
  EXPORT_UNAPPLIED_ITEMS:         'TASAF_PAYMENT_EXPORT_UNAPPLIED_ITEMS',
  // Dashboard
  SEARCH_EPAYMENT_BENEFICIARY_ITEMS: 'TASAF_PAYMENT_EPAYMENT_BENEFICIARY_ITEMS',
  SEARCH_EPAYMENT_FSP_ITEMS:      'TASAF_PAYMENT_EPAYMENT_FSP_ITEMS',
  EXPORT_EPAYMENT_SUMMARY:        'TASAF_PAYMENT_EPAYMENT_EXPORT',
  FETCH_EPAYMENT_SUMMARY:         'TASAF_PAYMENT_EPAYMENT_SUMMARY',
  FETCH_DASHBOARD_COUNTS:         'TASAF_PAYMENT_DASHBOARD_COUNTS',
  FETCH_ACCOUNT_STATUS_COUNTS:    'TASAF_PAYMENT_ACCOUNT_STATUS_COUNTS',
};

export const MUTATION_SERVICE = {
  PAYMENT_ACCOUNT: {
    CREATE: 'createPaymentAccount',
    UPDATE: 'updatePaymentAccount',
    DELETE: 'deletePaymentAccount',
  },
  VERIFICATION: {
    RUN:              'runVerification',
    RUN_BATCH:        'runBatchVerification',
    APPROVE:          'approvePaymentAccounts',
  },
  PRE_AUDIT: {
    RUN: 'runPreAudit',
    RUN_BATCH: 'runBatchPreAudit',
  },
  PAYLIST: {
    GENERATE: 'generatePaylist',
    APPROVE:  'approvePaylist',
    SUBMIT:   'submitPaylist',
  },
};

const STORE_STATE = {
  submittingMutation: false,
  mutation: {},

  // Payment accounts
  fetchingPaymentAccounts: false,
  fetchedPaymentAccounts: false,
  errorPaymentAccounts: null,
  paymentAccounts: [],
  paymentAccountsPageInfo: {},
  paymentAccountsTotalCount: 0,

  fetchingPaymentAccount: false,
  fetchedPaymentAccount: false,
  paymentAccount: null,
  errorPaymentAccount: null,

  // MUSE verification records
  fetchingMuseVerificationRecords: false,
  fetchedMuseVerificationRecords: false,
  errorMuseVerificationRecords: null,
  museVerificationRecords: [],
  museVerificationRecordsPageInfo: {},
  museVerificationRecordsTotalCount: 0,

  // Paylists
  fetchingPaylists: false,
  fetchedPaylists: false,
  errorPaylists: null,
  paylists: [],
  paylistsPageInfo: {},
  paylistsTotalCount: 0,

  // Paylist items
  fetchingPaylistItems: false,
  fetchedPaylistItems: false,
  errorPaylistItems: null,
  paylistItems: [],
  paylistItemsPageInfo: {},
  paylistItemsTotalCount: 0,
  fetchingUnappliedItems: false,
  fetchedUnappliedItems: false,
  errorUnappliedItems: null,
  unappliedItems: [],
  unappliedItemsPageInfo: {},
  unappliedItemsTotalCount: 0,

  // Return feedback
  fetchingReturnFeedback: false,
  fetchedReturnFeedback: false,
  errorReturnFeedback: null,
  returnFeedback: [],
  returnFeedbackPageInfo: {},
  returnFeedbackTotalCount: 0,

  // Dashboard counts
  fetchingDashboard: false,
  fetchedDashboard: false,
  errorDashboard: null,
  dashboardCounts: { accounts: {}, paylists: {} },
  accountStatusCounts: {},
  fspProviders: [],
  fetchingFspProviders: false,
  museSettings: null,
  museReadiness: null,
  museChanges: [],
  gepgSettings: null,
  gepgReadiness: null,
  gepgChanges: [],
  gepgRequests: [],
  gepgRequestsTotal: 0,
  tipsSettings: null,
  tipsReadiness: null,
  tipsChanges: [],
  tipsRequests: [],
  tipsRequestsTotal: 0,
  fetchingGepgRequests: false,
  gepgItems: { total: 0, rows: [] },
  fetchingGepgItems: false,
  fetchingMuseChanges: false,
  fetchingVerificationPreview: false,
  verificationPreview: null,
  errorVerificationPreview: null,
  fetchingMusePreview: false,
  musePreview: null,
  errorMusePreview: null,
  fetchingGenerationPreview: false,
  generationPreview: null,
  disbursementReport: null,
  fetchingDisbursementReport: false,
  errorDisbursementReport: null,
  errorGenerationPreview: null,

  // Auditor Reports tab
  fetchingEpaymentSummary: false,
  fetchedEpaymentSummary: false,
  epaymentSummary: null,
  epaymentSummaryExport: null,
  fetchingFspItems: false,
  fetchedFspItems: false,
  fspItems: [],
  fspItemsPageInfo: {},
  fspItemsTotalCount: 0,
  errorFspItems: null,
  fetchingBeneficiaryItems: false,
  fetchedBeneficiaryItems: false,
  beneficiaryItems: [],
  beneficiaryItemsPageInfo: {},
  beneficiaryItemsTotalCount: 0,
  errorBeneficiaryItems: null,
  fetchingEpaymentSummaryExport: false,
  errorEpaymentSummary: null,

  // Generation stepper picker
  fetchingPayrolls: false,
  fetchedPayrolls: false,
  errorPayrolls: null,
  payrolls: [],

  // Single paylist + its rich payroll (read-only, for the paylist PDF export)
  fetchingPaylistExport: false,
  fetchedPaylistExport: false,
  errorPaylistExport: null,
  paylistExport: null,
  paylistHeader: null,
  fetchingPaylistHeader: false,
  paylistActionResult: null,
  paylistMuseLog: [],
  fetchingPaylistMuseLog: false,
  paylistFspOptions: [],
  paylistItemsExport: null,
  fetchingPaylistItemsExport: false,
};

const parseJson = (value) => {
  if (typeof value !== 'string') return value ?? null;
  try { return JSON.parse(value); } catch (e) { return null; }
};

const mutationLogError = (raw) => {
  if (!raw) return null;
  const parsed = parseJson(raw);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  if (first && typeof first === 'object') return first.detail || first.message || null;
  return String(raw);
};

function reducer(state = STORE_STATE, action) {
  switch (action.type) {

    // ─── Payment Accounts ───────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.SEARCH_PAYMENT_ACCOUNTS):
      return {
        ...state,
        fetchingPaymentAccounts: true,
        fetchedPaymentAccounts: false,
        paymentAccounts: [],
        errorPaymentAccounts: null,
        paymentAccountsPageInfo: {},
        paymentAccountsTotalCount: 0,
      };
    case SUCCESS(ACTION_TYPE.SEARCH_PAYMENT_ACCOUNTS):
      return {
        ...state,
        fetchingPaymentAccounts: false,
        fetchedPaymentAccounts: true,
        paymentAccounts: parseData(action.payload.data.paymentAccount)?.map((a) => ({
          ...a,
          id: decodeId(a.id),
          verificationStatus: normalizeVerificationStatus(a.verificationStatus),
        })),
        paymentAccountsPageInfo: pageInfo(action.payload.data.paymentAccount),
        paymentAccountsTotalCount: action.payload.data.paymentAccount?.totalCount ?? 0,
        errorPaymentAccounts: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_PAYMENT_ACCOUNTS):
      return { ...state, fetchingPaymentAccounts: false, errorPaymentAccounts: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.GET_PAYMENT_ACCOUNT):
      return { ...state, fetchingPaymentAccount: true, fetchedPaymentAccount: false, paymentAccount: null, errorPaymentAccount: null };
    case SUCCESS(ACTION_TYPE.GET_PAYMENT_ACCOUNT):
      return {
        ...state,
        fetchingPaymentAccount: false,
        fetchedPaymentAccount: true,
        paymentAccount: parseData(action.payload.data.paymentAccount)?.map((a) => ({
          ...a,
          id: decodeId(a.id),
          verificationStatus: normalizeVerificationStatus(a.verificationStatus),
        }))?.[0],
        errorPaymentAccount: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.GET_PAYMENT_ACCOUNT):
      return { ...state, fetchingPaymentAccount: false, errorPaymentAccount: formatServerError(action.payload) };
    case CLEAR(ACTION_TYPE.GET_PAYMENT_ACCOUNT):
      return { ...state, fetchingPaymentAccount: false, fetchedPaymentAccount: false, paymentAccount: null, errorPaymentAccount: null };

    // ─── MUSE Verification Records ──────────────────────────────────────────
    case REQUEST(ACTION_TYPE.SEARCH_MUSE_VERIFICATION_RECORDS):
      return { ...state, fetchingMuseVerificationRecords: true, fetchedMuseVerificationRecords: false, museVerificationRecords: [], errorMuseVerificationRecords: null };
    case SUCCESS(ACTION_TYPE.SEARCH_MUSE_VERIFICATION_RECORDS):
      return {
        ...state,
        fetchingMuseVerificationRecords: false,
        fetchedMuseVerificationRecords: true,
        museVerificationRecords: parseData(action.payload.data.museVerificationRecord)?.map((r) => ({ ...r, id: decodeId(r.id) })),
        museVerificationRecordsPageInfo: pageInfo(action.payload.data.museVerificationRecord),
        museVerificationRecordsTotalCount: action.payload.data.museVerificationRecord?.totalCount ?? 0,
        errorMuseVerificationRecords: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_MUSE_VERIFICATION_RECORDS):
      return { ...state, fetchingMuseVerificationRecords: false, errorMuseVerificationRecords: formatServerError(action.payload) };

    // ─── Paylists ───────────────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.SEARCH_PAYLISTS):
      return { ...state, fetchingPaylists: true, fetchedPaylists: false, paylists: [], errorPaylists: null };
    case SUCCESS(ACTION_TYPE.SEARCH_PAYLISTS):
      return {
        ...state,
        fetchingPaylists: false,
        fetchedPaylists: true,
        paylists: parseData(action.payload.data.paylist)?.map((p) => ({ ...p, id: decodeId(p.id) })),
        paylistsPageInfo: pageInfo(action.payload.data.paylist),
        paylistsTotalCount: action.payload.data.paylist?.totalCount ?? 0,
        errorPaylists: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_PAYLISTS):
      return { ...state, fetchingPaylists: false, errorPaylists: formatServerError(action.payload) };

    // ─── Paylist Items ──────────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.SEARCH_PAYLIST_ITEMS):
      return { ...state, fetchingPaylistItems: true, fetchedPaylistItems: false, paylistItems: [], errorPaylistItems: null };
    case SUCCESS(ACTION_TYPE.SEARCH_PAYLIST_ITEMS):
      return {
        ...state,
        fetchingPaylistItems: false,
        fetchedPaylistItems: true,
        paylistItems: parseData(action.payload.data.paylistItem)?.map((i) => ({ ...i, id: decodeId(i.id) })),
        paylistItemsPageInfo: pageInfo(action.payload.data.paylistItem),
        paylistItemsTotalCount: action.payload.data.paylistItem?.totalCount ?? 0,
        errorPaylistItems: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_PAYLIST_ITEMS):
      return { ...state, fetchingPaylistItems: false, errorPaylistItems: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.SEARCH_UNAPPLIED_ITEMS):
      return { ...state, fetchingUnappliedItems: true, fetchedUnappliedItems: false, unappliedItems: [], errorUnappliedItems: null };
    case SUCCESS(ACTION_TYPE.SEARCH_UNAPPLIED_ITEMS):
      return {
        ...state,
        fetchingUnappliedItems: false,
        fetchedUnappliedItems: true,
        unappliedItems: parseData(action.payload.data.paylistItem)?.map((i) => ({ ...i, id: decodeId(i.id) })),
        unappliedItemsPageInfo: pageInfo(action.payload.data.paylistItem),
        unappliedItemsTotalCount: action.payload.data.paylistItem?.totalCount ?? 0,
        errorUnappliedItems: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_UNAPPLIED_ITEMS):
      return { ...state, fetchingUnappliedItems: false, errorUnappliedItems: formatServerError(action.payload) };

    // ─── Return Feedback ────────────────────────────────────────────────────


    case REQUEST(ACTION_TYPE.SEARCH_FSP_MAPPINGS):


      return { ...state, fetchingFspMappings: true };


    case SUCCESS(ACTION_TYPE.SEARCH_FSP_MAPPINGS):


      return {


        ...state,


        fetchingFspMappings: false,


        fetchedFspMappings: true,


        fspMappings: parseData(action.payload.data.fspMapping),


        fspMappingsPageInfo: pageInfo(action.payload.data.fspMapping),


        fspMappingsTotalCount: action.payload.data.fspMapping?.totalCount ?? 0,


      };


    case ERROR(ACTION_TYPE.SEARCH_FSP_MAPPINGS):


      return { ...state, fetchingFspMappings: false, errorFspMappings: formatServerError(action.payload) };


    case REQUEST(ACTION_TYPE.FETCH_FSP_BAND_SET):
      return { ...state, fetchingBandSet: true };
    case SUCCESS(ACTION_TYPE.FETCH_FSP_BAND_SET):
      return { ...state, fetchingBandSet: false, fspBandSet: action.payload.data.fspBandSet ?? [] };
    case ERROR(ACTION_TYPE.FETCH_FSP_BAND_SET):
      return { ...state, fetchingBandSet: false };
    case REQUEST(ACTION_TYPE.FETCH_FSP_PROVIDERS):
      return { ...state, fetchingFspProviders: true };
    case SUCCESS(ACTION_TYPE.FETCH_FSP_PROVIDERS):
      return { ...state, fetchingFspProviders: false, fspProviders: action.payload.data?.fspProviders ?? [] };
    case ERROR(ACTION_TYPE.FETCH_FSP_PROVIDERS):
      return { ...state, fetchingFspProviders: false };
    case REQUEST(ACTION_TYPE.FETCH_MUSE_CHANGES):
      return { ...state, fetchingMuseChanges: true };
    case SUCCESS(ACTION_TYPE.FETCH_MUSE_CHANGES): {
      const raw = action.payload.data?.museChangeRequests;
      let rows = raw;
      try { rows = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { rows = []; }
      return { ...state, fetchingMuseChanges: false, museChanges: rows || [] };
    }
    case ERROR(ACTION_TYPE.FETCH_MUSE_CHANGES):
      return { ...state, fetchingMuseChanges: false };
    case SUCCESS(ACTION_TYPE.FETCH_GEPG_SETTINGS):
      return {
        ...state,
        gepgSettings: action.payload.data?.gepgSettings ?? null,
        gepgReadiness: action.payload.data?.gepgReadiness ?? null,
      };
    case SUCCESS(ACTION_TYPE.FETCH_GEPG_CHANGES):
      return { ...state, gepgChanges: parseJson(action.payload.data?.museChangeRequests) || [] };
    case REQUEST(ACTION_TYPE.FETCH_GEPG_REQUESTS):
      return { ...state, fetchingGepgRequests: true };
    case SUCCESS(ACTION_TYPE.FETCH_GEPG_REQUESTS): {
      const page = parseJson(action.payload.data?.gepgVerificationRequests) || {};
      return {
        ...state, fetchingGepgRequests: false, gepgRequests: page.rows || [], gepgRequestsTotal: page.total || 0,
      };
    }
    case ERROR(ACTION_TYPE.FETCH_GEPG_REQUESTS):
      return { ...state, fetchingGepgRequests: false };
    case REQUEST(ACTION_TYPE.FETCH_GEPG_ITEMS):
      return { ...state, fetchingGepgItems: true };
    case SUCCESS(ACTION_TYPE.FETCH_GEPG_ITEMS):
      return { ...state, fetchingGepgItems: false, gepgItems: parseJson(action.payload.data?.gepgVerificationItems) || { total: 0, rows: [] } };
    case ERROR(ACTION_TYPE.FETCH_GEPG_ITEMS):
      return { ...state, fetchingGepgItems: false };
    case SUCCESS(ACTION_TYPE.FETCH_TIPS_SETTINGS):
      return {
        ...state,
        tipsSettings: parseJson(action.payload.data?.tipsSettings) || null,
        tipsReadiness: parseJson(action.payload.data?.tipsReadiness) || null,
      };
    case SUCCESS(ACTION_TYPE.FETCH_TIPS_CHANGES):
      return { ...state, tipsChanges: parseJson(action.payload.data?.museChangeRequests) || [] };
    case REQUEST(ACTION_TYPE.FETCH_TIPS_REQUESTS):
      return { ...state, fetchingTipsRequests: true };
    case SUCCESS(ACTION_TYPE.FETCH_TIPS_REQUESTS): {
      const page = parseJson(action.payload.data?.tipsLookupRequests) || {};
      return {
        ...state, fetchingTipsRequests: false, tipsRequests: page.rows || [], tipsRequestsTotal: page.total || 0,
      };
    }
    case ERROR(ACTION_TYPE.FETCH_TIPS_REQUESTS):
      return { ...state, fetchingTipsRequests: false };
    case REQUEST(ACTION_TYPE.FETCH_TIPS_ITEMS):
      return { ...state, fetchingTipsItems: true };
    case SUCCESS(ACTION_TYPE.FETCH_TIPS_ITEMS):
      return { ...state, fetchingTipsItems: false, tipsItems: parseJson(action.payload.data?.tipsLookupItems) || { total: 0, rows: [] } };
    case ERROR(ACTION_TYPE.FETCH_TIPS_ITEMS):
      return { ...state, fetchingTipsItems: false };
    case SUCCESS(ACTION_TYPE.FETCH_MUSE_SETTINGS): {
      const s = action.payload.data?.museSettings ?? null;
      let gl = s?.glAccounts ?? [];
      try { gl = typeof gl === 'string' ? JSON.parse(gl) : gl; } catch (e) { gl = []; }
      return {
        ...state,
        museSettings: s ? { ...s, glAccounts: gl || [] } : null,
        museReadiness: action.payload.data?.museReadiness ?? null,
      };
    }


    case REQUEST(ACTION_TYPE.SEARCH_WITHDRAWAL_CHARGES):

      return { ...state, fetchingWithdrawalCharges: true, errorWithdrawalCharges: null };

    case SUCCESS(ACTION_TYPE.SEARCH_WITHDRAWAL_CHARGES):

      return {

        ...state,

        fetchingWithdrawalCharges: false,

        fetchedWithdrawalCharges: true,

        withdrawalCharges: parseData(action.payload.data.withdrawalCharge),

        withdrawalChargesPageInfo: pageInfo(action.payload.data.withdrawalCharge),

        withdrawalChargesTotalCount: action.payload.data.withdrawalCharge?.totalCount ?? 0,

      };

    case ERROR(ACTION_TYPE.SEARCH_WITHDRAWAL_CHARGES):

      return { ...state, fetchingWithdrawalCharges: false, errorWithdrawalCharges: formatServerError(action.payload) };


    case REQUEST(ACTION_TYPE.SEARCH_RETURN_FEEDBACK):
      return { ...state, fetchingReturnFeedback: true, fetchedReturnFeedback: false, returnFeedback: [], errorReturnFeedback: null };
    case SUCCESS(ACTION_TYPE.SEARCH_RETURN_FEEDBACK):
      return {
        ...state,
        fetchingReturnFeedback: false,
        fetchedReturnFeedback: true,
        returnFeedback: parseData(action.payload.data.returnFeedback)?.map((f) => ({ ...f, id: decodeId(f.id) })),
        returnFeedbackPageInfo: pageInfo(action.payload.data.returnFeedback),
        returnFeedbackTotalCount: action.payload.data.returnFeedback?.totalCount ?? 0,
        errorReturnFeedback: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_RETURN_FEEDBACK):
      return { ...state, fetchingReturnFeedback: false, errorReturnFeedback: formatServerError(action.payload) };

    // ─── Summary of e-Payment by FSP ────────────────────────────────────────
    case REQUEST(ACTION_TYPE.FETCH_EPAYMENT_SUMMARY):
      return {
        ...state, fetchingEpaymentSummary: true, fetchedEpaymentSummary: false, errorEpaymentSummary: null,
      };
    case SUCCESS(ACTION_TYPE.FETCH_EPAYMENT_SUMMARY):
      return {
        ...state,
        fetchingEpaymentSummary: false,
        fetchedEpaymentSummary: true,
        epaymentSummary: action.payload.data.epaymentSummaryByFsp ?? null,
        errorEpaymentSummary: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.FETCH_EPAYMENT_SUMMARY):
      return { ...state, fetchingEpaymentSummary: false, errorEpaymentSummary: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.SEARCH_EPAYMENT_BENEFICIARY_ITEMS):
      return {
        ...state, fetchingBeneficiaryItems: true, fetchedBeneficiaryItems: false,
        beneficiaryItems: [], beneficiaryItemsPageInfo: {}, beneficiaryItemsTotalCount: 0,
        errorBeneficiaryItems: null,
      };
    case SUCCESS(ACTION_TYPE.SEARCH_EPAYMENT_BENEFICIARY_ITEMS):
      return {
        ...state,
        fetchingBeneficiaryItems: false,
        fetchedBeneficiaryItems: true,
        beneficiaryItems: parseData(action.payload.data.epaymentBeneficiaryItems),
        beneficiaryItemsPageInfo: pageInfo(action.payload.data.epaymentBeneficiaryItems),
        beneficiaryItemsTotalCount: action.payload.data.epaymentBeneficiaryItems?.totalCount ?? 0,
        errorBeneficiaryItems: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_EPAYMENT_BENEFICIARY_ITEMS):
      return {
        ...state, fetchingBeneficiaryItems: false,
        errorBeneficiaryItems: formatServerError(action.payload),
      };

    case REQUEST(ACTION_TYPE.SEARCH_EPAYMENT_FSP_ITEMS):
      return {
        ...state, fetchingFspItems: true, fetchedFspItems: false, fspItems: [],
        fspItemsPageInfo: {}, fspItemsTotalCount: 0, errorFspItems: null,
      };
    case SUCCESS(ACTION_TYPE.SEARCH_EPAYMENT_FSP_ITEMS):
      return {
        ...state,
        fetchingFspItems: false,
        fetchedFspItems: true,
        fspItems: parseData(action.payload.data.epaymentFspItems),
        fspItemsPageInfo: pageInfo(action.payload.data.epaymentFspItems),
        fspItemsTotalCount: action.payload.data.epaymentFspItems?.totalCount ?? 0,
        errorFspItems: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_EPAYMENT_FSP_ITEMS):
      return { ...state, fetchingFspItems: false, errorFspItems: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.EXPORT_EPAYMENT_SUMMARY):
      return { ...state, fetchingEpaymentSummaryExport: true, epaymentSummaryExport: null };
    case SUCCESS(ACTION_TYPE.EXPORT_EPAYMENT_SUMMARY):
      return {
        ...state,
        fetchingEpaymentSummaryExport: false,
        epaymentSummaryExport: action.payload.data.epaymentSummaryByFspExport ?? null,
      };
    case ERROR(ACTION_TYPE.EXPORT_EPAYMENT_SUMMARY):
      return { ...state, fetchingEpaymentSummaryExport: false };

    // ─── Payrolls (stepper picker) ──────────────────────────────────────────
    case REQUEST(ACTION_TYPE.SEARCH_PAYROLLS):
      return {
        ...state, fetchingPayrolls: true, fetchedPayrolls: false, payrolls: [], errorPayrolls: null,
      };
    case SUCCESS(ACTION_TYPE.SEARCH_PAYROLLS):
      return {
        ...state,
        fetchingPayrolls: false,
        fetchedPayrolls: true,
        payrolls: parseData(action.payload.data.payroll)?.map((p) => ({ ...p, uuid: decodeId(p.id) })) ?? [],
        errorPayrolls: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.SEARCH_PAYROLLS):
      return { ...state, fetchingPayrolls: false, errorPayrolls: formatServerError(action.payload) };

    // ─── Single paylist: header (status, buttons) ───────────────────────────
    case REQUEST(ACTION_TYPE.GET_PAYLIST_HEADER):
      return { ...state, fetchingPaylistHeader: true };
    case SUCCESS(ACTION_TYPE.GET_PAYLIST_HEADER): {
      const paylist = parseData(action.payload.data.paylist)?.[0] ?? null;
      return {
        ...state,
        fetchingPaylistHeader: false,
        paylistHeader: paylist && {
          ...paylist,
          summary: parseJson(paylist.summary),
          lastSubmit: parseJson(paylist.lastSubmit),
          approval: parseJson(paylist.approval),
          museRejections: parseJson(paylist.museRejections) || [],
          withdrawnHold: parseJson(paylist.withdrawnHold),
        },
      };
    }
    case ERROR(ACTION_TYPE.GET_PAYLIST_HEADER):
      return { ...state, fetchingPaylistHeader: false };

    // ─── Approve / Submit ───────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.PAYLIST_ACTION):
      return {
        ...state, submittingMutation: true, mutation: action.meta, paylistActionResult: null,
      };
    case SUCCESS(ACTION_TYPE.PAYLIST_ACTION):
      return {
        ...state,
        submittingMutation: false,
        paylistActionResult: {
          kind: action.meta.kind,
          status: action.payload?.status ?? null,
          error: mutationLogError(action.payload?.error),
        },
      };
    case ERROR(ACTION_TYPE.PAYLIST_ACTION):
      return {
        ...state,
        submittingMutation: false,
        paylistActionResult: {
          kind: action.meta.kind, status: 1, error: formatServerError(action.payload)?.message ?? null,
        },
      };

    case REQUEST(ACTION_TYPE.PAYLIST_MUSE_LOG):
      return { ...state, fetchingPaylistMuseLog: true };
    case SUCCESS(ACTION_TYPE.PAYLIST_MUSE_LOG):
      return { ...state, fetchingPaylistMuseLog: false, paylistMuseLog: action.payload.data?.paylistMuseLog ?? [] };
    case ERROR(ACTION_TYPE.PAYLIST_MUSE_LOG):
      return { ...state, fetchingPaylistMuseLog: false };

    case REQUEST(ACTION_TYPE.PAYLIST_FSP_OPTIONS):
      return { ...state, paylistFspOptions: [] };
    case SUCCESS(ACTION_TYPE.PAYLIST_FSP_OPTIONS):
      return { ...state, paylistFspOptions: action.payload.data?.paylistFspOptions ?? [] };

    case REQUEST(ACTION_TYPE.EXPORT_PAYLIST_ITEMS):
      return { ...state, fetchingPaylistItemsExport: true, paylistItemsExport: null };
    case SUCCESS(ACTION_TYPE.EXPORT_PAYLIST_ITEMS):
      return {
        ...state, fetchingPaylistItemsExport: false, paylistItemsExport: action.payload.data?.paylistItemsExport ?? null,
      };
    case ERROR(ACTION_TYPE.EXPORT_PAYLIST_ITEMS):
      return { ...state, fetchingPaylistItemsExport: false };

    // ─── Single paylist (+ rich payroll) for PDF export ─────────────────────
    case REQUEST(ACTION_TYPE.GET_PAYLIST_EXPORT):
      return {
        ...state, fetchingPaylistExport: true, fetchedPaylistExport: false, paylistExport: null, errorPaylistExport: null,
      };
    case SUCCESS(ACTION_TYPE.GET_PAYLIST_EXPORT):
      return {
        ...state,
        fetchingPaylistExport: false,
        fetchedPaylistExport: true,
        paylistExport: {
          ...parseData(action.payload.data.paylist)?.[0],
          pdfRows: JSON.parse(action.payload.data.paylistPdfRows || '[]'),
          pdfBreakdown: JSON.parse(action.payload.data.paylistPdfBreakdown || 'null'),
        },
        errorPaylistExport: formatGraphQLError(action.payload),
      };
    case ERROR(ACTION_TYPE.GET_PAYLIST_EXPORT):
      return { ...state, fetchingPaylistExport: false, errorPaylistExport: formatServerError(action.payload) };

    // ─── Dashboard ─────────────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.FETCH_DASHBOARD_COUNTS):
      return { ...state, fetchingDashboard: true, fetchedDashboard: false, errorDashboard: null };
    case SUCCESS(ACTION_TYPE.FETCH_DASHBOARD_COUNTS): {
      const summary = action.payload.data.paymentDashboardSummary ?? {};
      const accounts = {};
      (summary.accounts ?? []).forEach((row) => { accounts[row.status] = row.count ?? 0; });
      const paylists = {};
      const paylistAmounts = {};
      const paylistBeneficiaries = {};
      (summary.paylists ?? []).forEach((row) => {
        paylists[row.status] = row.count ?? 0;
        paylistAmounts[row.status] = row.amount ?? 0;
        paylistBeneficiaries[row.status] = row.beneficiaries ?? 0;
      });
      return {
        ...state,
        fetchingDashboard: false,
        fetchedDashboard: true,
        dashboardCounts: {
          accounts,
          paylists,
          paylistAmounts,
          paylistBeneficiaries,
          totals: {
            accounts: summary.totalAccounts ?? 0,
            paylists: summary.totalPaylists ?? 0,
            inProcessAmount: summary.inProcessAmount ?? 0,
            paidAmount: summary.paidAmount ?? 0,
          },
        },
        errorDashboard: formatGraphQLError(action.payload),
      };
    }
    case ERROR(ACTION_TYPE.FETCH_DASHBOARD_COUNTS):
      return { ...state, fetchingDashboard: false, errorDashboard: formatServerError(action.payload) };

    case SUCCESS(ACTION_TYPE.FETCH_ACCOUNT_STATUS_COUNTS): {
      const accountStatusCounts = {};
      (action.payload.data.paymentAccountStatusCounts ?? []).forEach((row) => {
        accountStatusCounts[row.status] = row.count ?? 0;
      });
      return { ...state, accountStatusCounts };
    }

    case REQUEST(ACTION_TYPE.VERIFICATION_PREVIEW):
      return {
        ...state, fetchingVerificationPreview: true, verificationPreview: null, errorVerificationPreview: null,
      };
    case SUCCESS(ACTION_TYPE.VERIFICATION_PREVIEW): {
      // graphene JSONString arrives as a string.
      const raw = action.payload?.data?.verificationBatchPreview;
      let preview = raw;
      try { preview = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { preview = null; }
      return {
        ...state,
        fetchingVerificationPreview: false,
        verificationPreview: preview,
        errorVerificationPreview: formatGraphQLError(action.payload),
      };
    }
    case ERROR(ACTION_TYPE.VERIFICATION_PREVIEW):
      return {
        ...state, fetchingVerificationPreview: false, errorVerificationPreview: formatServerError(action.payload),
      };

    case REQUEST(ACTION_TYPE.DISBURSEMENT_REPORT):
      return { ...state, fetchingDisbursementReport: true, disbursementReport: null, errorDisbursementReport: null };
    case SUCCESS(ACTION_TYPE.DISBURSEMENT_REPORT): {
      const raw = action.payload?.data?.disbursementReport;
      let report = raw;
      try { report = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { report = null; }
      return {
        ...state,
        fetchingDisbursementReport: false,
        disbursementReport: report,
        errorDisbursementReport: formatGraphQLError(action.payload),
      };
    }
    case ERROR(ACTION_TYPE.DISBURSEMENT_REPORT):
      return { ...state, fetchingDisbursementReport: false, errorDisbursementReport: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.GENERATION_PREVIEW):
      return { ...state, fetchingGenerationPreview: true, generationPreview: null, errorGenerationPreview: null };
    case SUCCESS(ACTION_TYPE.GENERATION_PREVIEW): {
      const raw = action.payload?.data?.paylistGenerationPreview;
      let preview = raw;
      try { preview = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { preview = null; }
      return {
        ...state,
        fetchingGenerationPreview: false,
        generationPreview: preview,
        errorGenerationPreview: formatGraphQLError(action.payload),
      };
    }
    case ERROR(ACTION_TYPE.GENERATION_PREVIEW):
      return { ...state, fetchingGenerationPreview: false, errorGenerationPreview: formatServerError(action.payload) };

    case REQUEST(ACTION_TYPE.MUSE_PAYLIST_PREVIEW):
      return {
        ...state, fetchingMusePreview: true, musePreview: null, errorMusePreview: null,
      };
    case SUCCESS(ACTION_TYPE.MUSE_PAYLIST_PREVIEW): {
      const raw = action.payload?.data?.paylistMusePreview;
      let preview = raw;
      try { preview = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { preview = null; }
      return {
        ...state,
        fetchingMusePreview: false,
        musePreview: preview,
        errorMusePreview: formatGraphQLError(action.payload),
      };
    }
    case ERROR(ACTION_TYPE.MUSE_PAYLIST_PREVIEW):
      return { ...state, fetchingMusePreview: false, errorMusePreview: formatServerError(action.payload) };

    // ─── Mutations ──────────────────────────────────────────────────────────
    case REQUEST(ACTION_TYPE.MUTATION):
      return dispatchMutationReq(state, action);
    case ERROR(ACTION_TYPE.MUTATION):
      return { ...dispatchMutationErr(state, action), submittingMutation: false };
    case SUCCESS(ACTION_TYPE.CREATE_PAYMENT_ACCOUNT):
      return mutationResp(state, MUTATION_SERVICE.PAYMENT_ACCOUNT.CREATE, action);
    case SUCCESS(ACTION_TYPE.UPDATE_PAYMENT_ACCOUNT):
      return mutationResp(state, MUTATION_SERVICE.PAYMENT_ACCOUNT.UPDATE, action);
    case SUCCESS(ACTION_TYPE.DELETE_PAYMENT_ACCOUNT):
      return mutationResp(state, MUTATION_SERVICE.PAYMENT_ACCOUNT.DELETE, action);
    case SUCCESS(ACTION_TYPE.RUN_VERIFICATION):
      return mutationResp(state, MUTATION_SERVICE.VERIFICATION.RUN, action);
    case SUCCESS(ACTION_TYPE.RUN_BATCH_VERIFICATION):
      return mutationResp(state, MUTATION_SERVICE.VERIFICATION.RUN_BATCH, action);
    case SUCCESS(ACTION_TYPE.APPROVE_ACCOUNTS):
      return mutationResp(state, MUTATION_SERVICE.VERIFICATION.APPROVE, action);
    case SUCCESS(ACTION_TYPE.RUN_PRE_AUDIT):
      return mutationResp(state, MUTATION_SERVICE.PRE_AUDIT.RUN, action);
    case SUCCESS(ACTION_TYPE.RUN_BATCH_PRE_AUDIT):
      return mutationResp(state, MUTATION_SERVICE.PRE_AUDIT.RUN_BATCH, action);
    case SUCCESS(ACTION_TYPE.GENERATE_PAYLIST):
      return mutationResp(state, MUTATION_SERVICE.PAYLIST.GENERATE, action);
    case SUCCESS(ACTION_TYPE.APPROVE_PAYLIST):
      return mutationResp(state, MUTATION_SERVICE.PAYLIST.APPROVE, action);
    case SUCCESS(ACTION_TYPE.SUBMIT_PAYLIST):
      return mutationResp(state, MUTATION_SERVICE.PAYLIST.SUBMIT, action);
    // Charges-page saves: clear submittingMutation so the page refreshes and journals.
    case 'TASAF_PAYMENT_SAVE_FSP_MAPPING_RESP':
      return mutationResp(state, 'saveFspMapping', action);
    case 'TASAF_PAYMENT_DELETE_FSP_MAPPING_RESP':
      return mutationResp(state, 'deleteFspMapping', action);
    case 'TASAF_PAYMENT_SAVE_FSP_CHARGES_RESP':
      return mutationResp(state, 'saveFspCharges', action);
    case 'TASAF_PAYMENT_SAVE_WITHDRAWAL_CHARGE_RESP':
      return mutationResp(state, 'saveWithdrawalCharge', action);
    case 'TASAF_PAYMENT_DELETE_WITHDRAWAL_CHARGE_RESP':
      return mutationResp(state, 'deleteWithdrawalCharge', action);
    case 'TASAF_PAYMENT_IMPORT_WITHDRAWAL_CHARGES_RESP':
      return mutationResp(state, 'importWithdrawalCharges', action);
    case SUCCESS(ACTION_TYPE.SAVE_FSP_PROFILE):
      return mutationResp(state, 'saveFspProfile', action);
    case SUCCESS(ACTION_TYPE.DELETE_FSP):
      return mutationResp(state, 'deleteFsp', action);
    case SUCCESS(ACTION_TYPE.SAVE_MUSE_SETTINGS):
      return mutationResp(state, 'saveMuseSettings', action);
    case SUCCESS(ACTION_TYPE.MUSE_CHANGE_DECISION):
      return mutationResp(state, 'cancelMuseChange', action);
    case SUCCESS(ACTION_TYPE.SAVE_GEPG_SETTINGS):
      return mutationResp(state, 'saveGepgSettings', action);
    case SUCCESS(ACTION_TYPE.RESEND_GEPG_VERIFICATION):
      return mutationResp(state, 'resendGepgVerification', action);
    case SUCCESS(ACTION_TYPE.RELEASE_GEPG_VERIFICATION):
      return mutationResp(state, 'releaseGepgVerification', action);
    case SUCCESS(ACTION_TYPE.SAVE_TIPS_SETTINGS):
      return mutationResp(state, 'saveTipsSettings', action);
    case SUCCESS(ACTION_TYPE.RESEND_TIPS_LOOKUP):
      return mutationResp(state, 'resendTipsLookup', action);
    case SUCCESS(ACTION_TYPE.RELEASE_TIPS_LOOKUP):
      return mutationResp(state, 'releaseTipsLookup', action);

    default:
      return state;
  }
}

export default reducer;
