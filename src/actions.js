/* eslint-disable max-len */
import {
  decodeId,
  formatGQLString,
  formatMutation,
  formatPageQueryWithCount,
  graphql,
} from '@openimis/fe-core';
import { ACTION_TYPE } from './reducer';
import { ERROR, REQUEST, SUCCESS } from './utils/action-type';

// ─── Projections ─────────────────────────────────────────────────────────────

export const PAYMENT_ACCOUNT_PROJECTION = () => [
  'lastFailureReason',
  'lastRequest',
  'id',
  'uuid',
  'accountNumber',
  'accountName',
  'recipientName',
  'householdVillage',
  'householdDistrict',
  'firstPaymentCheck',
  'fspType',
  'fspName',
  'verificationStatus',
  'museVerificationReference',
  'preAuditStatus',
  'activeCheckStatus',
  'isPrimary',
  'jsonExt',
  'isDeleted',
  'dateCreated',
  'dateUpdated',
  'groupBeneficiary { id uuid group { id uuid code } }',
  'verificationAttempts { result failureReason receivedAt expectedName returnedName matchScore matchReason matchMember }',
];

export const MUSE_VERIFICATION_RECORD_PROJECTION = () => [
  'id',
  'uuid',
  'museReference',
  'verificationType',
  'result',
  'failureReason',
  'receivedAt',
  'paymentAccount { id uuid accountNumber }',
];

export const PAYLIST_PROJECTION = () => [
  'id',
  'uuid',
  'batchType',
  'paymentType',
  'destination',
  'status',
  'generatedAt',
  'approvedAt',
  'submittedAt',
  'museBatchReference',
  'museStatusDesc',
  'museStatusAt',
  'itemCount',
  'batchGroup',
  'batchSequence',
  'batchTotal',
  'payroll { id }',
  'paymentCycle { id }',
];

export const PAYLIST_ITEM_PROJECTION = () => [
  'id',
  'uuid',
  'amount',
  'status',
  'museReference',
  'returnReason',
  'payeeCode',
  'paymentAccount { id uuid accountNumber accountName fspType fspName verificationStatus groupBeneficiary { id group { id code } } }',
  'benefitConsumption { id code }',
  'resolution',
  'repayment',
  'followUp',
  'suggestedAction',
  'unappliedDecision',
  'timesReturned',
  'museWithdrawal',
  'endToEndId',
  'orgEndToEndId',
  'returnReasonCode',
  'returnedAt',
  'paylist { id uuid museBatchReference status batchType }',
];

export const RETURN_FEEDBACK_PROJECTION = () => [
  'id',
  'uuid',
  'feedbackType',
  'reasonCode',
  'reasonDescription',
  'receivedAt',
  'paylistItem { id uuid paylist { id uuid } }',
];

export const PAYROLL_PICKER_PROJECTION = () => [
  'id',
  'name',
  'status',
  'paymentCycle { id code }',
];

export const PAYLIST_HEADER_PROJECTION = () => [
  'id',
  'uuid',
  'batchType',
  'destination',
  'status',
  'museBatchReference',
  'museStatusDesc',
  'museMsgId',
  'summary',
  'lastSubmit',
  'approval',
  'pendingCount',
  'withdrawnCount',
  'withdrawnHold',
  'museRejections',
];

export const PAYLIST_EXPORT_PROJECTION = () => [
  ...PAYLIST_HEADER_PROJECTION(),
  'payroll { id name paymentMethod '
    + 'paymentCycle { code startDate endDate } '
    + 'paymentPoint { id name location { id name parent { id name parent { id name } } } } }',
];

// ─── GQL string builder ───────────────────────────────────────────────────────

const formatPaymentAccountGQL = (account) => `
  ${account?.id ? `id: "${account.id}"` : ''}
  ${account?.groupBeneficiary ? `groupBeneficiaryId: "${decodeId(account.groupBeneficiary.id)}"` : ''}
  ${account?.accountNumber ? `accountNumber: "${formatGQLString(account.accountNumber)}"` : ''}
  ${account?.accountName ? `accountName: "${formatGQLString(account.accountName)}"` : ''}
  ${account?.fspType ? `fspType: "${account.fspType}"` : ''}
  ${account?.fspName ? `fspName: "${formatGQLString(account.fspName)}"` : ''}
  ${account?.isPrimary !== undefined ? `isPrimary: ${account.isPrimary}` : ''}
  ${account?.jsonExt ? `jsonExt: ${JSON.stringify(JSON.stringify(account.jsonExt))}` : ''}
`;

// ─── Payment Account queries ──────────────────────────────────────────────────

export function fetchPaymentAccounts(params) {
  const payload = formatPageQueryWithCount(
    'paymentAccount',
    params,
    PAYMENT_ACCOUNT_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_PAYMENT_ACCOUNTS);
}

export function fetchPaymentAccount(uuid) {
  const payload = formatPageQueryWithCount(
    'paymentAccount',
    [`uuid: "${uuid}"`],
    PAYMENT_ACCOUNT_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.GET_PAYMENT_ACCOUNT);
}

export function clearPaymentAccount() {
  return (dispatch) => {
    dispatch({ type: `${ACTION_TYPE.GET_PAYMENT_ACCOUNT}_CLEAR` });
  };
}

// ─── MUSE verification record queries ────────────────────────────────────────

export function fetchMuseVerificationRecords(params) {
  const payload = formatPageQueryWithCount(
    'museVerificationRecord',
    params,
    MUSE_VERIFICATION_RECORD_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_MUSE_VERIFICATION_RECORDS);
}

// ─── Paylist queries ──────────────────────────────────────────────────────────

export function fetchPaylists(params) {
  const payload = formatPageQueryWithCount(
    'paylist',
    params,
    PAYLIST_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_PAYLISTS);
}

export function fetchPaylistItems(params) {
  const payload = formatPageQueryWithCount(
    'paylistItem',
    params,
    PAYLIST_ITEM_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_PAYLIST_ITEMS);
}

export function fetchUnappliedItems(params) {
  const payload = formatPageQueryWithCount('paylistItem', params, PAYLIST_ITEM_PROJECTION());
  return graphql(payload, ACTION_TYPE.SEARCH_UNAPPLIED_ITEMS);
}

// ─── Return feedback queries ──────────────────────────────────────────────────

export function fetchReturnFeedback(params) {
  const payload = formatPageQueryWithCount(
    'returnFeedback',
    params,
    RETURN_FEEDBACK_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_RETURN_FEEDBACK);
}

// ─── Withdrawal charges (tariff table) ────────────────────────────────────────

const WITHDRAWAL_CHARGE_PROJECTION = () => [
  'id', 'uuid', 'fspCode', 'lowerAmount', 'upperAmount', 'withdrawal',
  'effectiveFrom', 'effectiveTo',
];

export function fetchWithdrawalCharges(params) {
  const payload = formatPageQueryWithCount('withdrawalCharge', params, WITHDRAWAL_CHARGE_PROJECTION());
  return graphql(payload, ACTION_TYPE.SEARCH_WITHDRAWAL_CHARGES);
}

export function saveWithdrawalCharge(charge, clientMutationLabel) {
  const mutation = formatMutation('saveWithdrawalCharge', formatChargeGQL(charge), clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_SAVE_WITHDRAWAL_CHARGE_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

export function deleteWithdrawalCharges(uuids, clientMutationLabel) {
  const mutation = formatMutation('deleteWithdrawalCharge',
    `uuids: [${uuids.map((u) => `"${u}"`).join(',')}]`, clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_DELETE_WITHDRAWAL_CHARGE_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

export function importWithdrawalCharges(csvContent, replace, clientMutationLabel) {
  // JSON.stringify escapes newlines and quotes so the CSV survives as a GraphQL string literal.
  const args = `csvContent: ${JSON.stringify(csvContent)}, replace: ${!!replace}`;
  const mutation = formatMutation('importWithdrawalCharges', args, clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_IMPORT_WITHDRAWAL_CHARGES_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

// graphene 2's Decimal only parses string literals: a bare 1739.00 is rejected.
const gqlDecimal = (v) => JSON.stringify(String(v));
const gqlText = (v) => JSON.stringify(String(v ?? ''));

function formatChargeGQL(c) {
  const parts = [
    `fspCode: "${c.fspCode}"`,
    `lowerAmount: ${gqlDecimal(c.lowerAmount)}`,
    `upperAmount: ${gqlDecimal(c.upperAmount)}`,
    `withdrawal: ${gqlDecimal(c.withdrawal)}`,
  ];
  if (c.uuid) parts.push(`uuid: "${c.uuid}"`);
  if (c.effectiveFrom) parts.push(`effectiveFrom: "${c.effectiveFrom}"`);
  if (c.effectiveTo) parts.push(`effectiveTo: "${c.effectiveTo}"`);
  return parts.join(', ');
}

// ─── FSP mappings (display name -> tariff code) ───────────────────────────────

export function fetchFspMappings(params) {
  const payload = formatPageQueryWithCount('fspMapping', params,
    ['id', 'uuid', 'fspName', 'fspCode']);
  return graphql(payload, ACTION_TYPE.SEARCH_FSP_MAPPINGS);
}

export function fetchFspBandSet(fspCode) {
  return graphql(`query { fspBandSet(fspCode: "${fspCode}") { id uuid lowerAmount upperAmount withdrawal effectiveFrom } }`,
    ACTION_TYPE.FETCH_FSP_BAND_SET);
}

// The whole tariff for one FSP goes in one action -- a half-applied set misprices payments.
export function saveFspCharges(fspCode, bands, reason, clientMutationLabel) {
  const rows = bands.map((b) => `{lowerAmount: ${gqlDecimal(b.lowerAmount)}, upperAmount: ${gqlDecimal(b.upperAmount)}, withdrawal: ${gqlDecimal(b.withdrawal)}}`).join(', ');
  const args = [`fspCode: "${fspCode}"`, `bands: [${rows}]`]
    .concat(reason?.trim() ? [`reason: ${JSON.stringify(reason.trim())}`] : []).join(', ');
  const mutation = formatMutation('saveFspCharges', args, clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_SAVE_FSP_CHARGES_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

// ─── FSP providers and MUSE settings ─────────────────────────────────────────

export function fetchFspProviders() {
  return graphql(
    'query { fspProviders { uuid fspCode name bandCount bankName fspType bic mobilePrefixes prefixesFromConfig names hasBands accounts missing pending bandsPending namesPending bandGaps bandLowest } }',
    ACTION_TYPE.FETCH_FSP_PROVIDERS,
  );
}

export function fetchMuseSettings() {
  return graphql(
    `query {
      museSettings { institutionCode payerAccount subBudgetClass paymentDesc
        isStp glAccounts environment dateUpdated }
      museReadiness { serverEnvironment settingsEnvironment environmentMismatch subBudgetClasses }
    }`,
    ACTION_TYPE.FETCH_MUSE_SETTINGS,
  );
}

function mutate(name, args, actionType, clientMutationLabel) {
  const mutation = formatMutation(name, args, clientMutationLabel);
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(actionType), ERROR(ACTION_TYPE.MUTATION)],
    { actionType, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

export function deleteFsp(fspCode, clientMutationLabel) {
  return mutate('deleteFsp', `fspCode: "${formatGQLString(fspCode)}"`, ACTION_TYPE.DELETE_FSP, clientMutationLabel);
}

export const splitPrefixes = (value) => String(value || '').split(/[\s,;]+/).filter(Boolean);

export function saveFspProfile(p, clientMutationLabel) {
  const q = gqlText;
  return mutate('saveFspProfile',
    `fspCode: ${q(p.fspCode)}, bankName: ${q(p.bankName)}, fspType: ${q(p.fspType)}, bic: ${q(p.bic)}`
    + `${p.fspType === 'MOBILE' && p.mobilePrefixes !== undefined
      ? `, mobilePrefixes: [${splitPrefixes(p.mobilePrefixes).map(q).join(', ')}]` : ''}`
    + `${p.reason ? `, reason: ${q(p.reason)}` : ''}`,
    ACTION_TYPE.SAVE_FSP_PROFILE, clientMutationLabel);
}

export function saveMuseSettings(s, clientMutationLabel, reason = '') {
  const q = gqlText;
  const blank = (v) => v === '' || v === null || v === undefined;
  const args = [
    `institutionCode: ${q(s.institutionCode)}`,
    `payerAccount: ${q(s.payerAccount)}`,
    ...(blank(s.subBudgetClass) ? [] : [`subBudgetClass: ${parseInt(s.subBudgetClass, 10)}`]),
    `paymentDesc: ${q(s.paymentDesc)}`,
    `isStp: ${!!s.isStp}`,
    `glAccounts: ${q(JSON.stringify(s.glAccounts || []))}`,
    ...(reason.trim() ? [`reason: ${q(reason.trim())}`] : []),
  ].join(', ');
  return mutate('saveMuseSettings', args, ACTION_TYPE.SAVE_MUSE_SETTINGS, clientMutationLabel);
}

export function fetchMuseChanges() {
  return graphql('query { museChangeRequests(kinds: ["SETTINGS", "FSP_PROFILE", "FSP_CHARGES", "FSP_NAMES"], limit: 500) }', ACTION_TYPE.FETCH_MUSE_CHANGES);
}

export function fetchGepgSettings() {
  return graphql(
    `query {
      gepgSettings { spCode spSysId serviceCode environment dateUpdated }
      gepgReadiness { ready settingsMissing providersMissing serverEnvironment settingsEnvironment
        environmentMismatch govesbEnabled apiCodeSet topic serviceCodeSet }
    }`,
    ACTION_TYPE.FETCH_GEPG_SETTINGS,
  );
}

export function fetchGepgChanges() {
  return graphql('query { museChangeRequests(kinds: ["GEPG_SETTINGS"], limit: 500) }', ACTION_TYPE.FETCH_GEPG_CHANGES);
}

export function saveGepgSettings(s, clientMutationLabel, reason = '') {
  const q = gqlText;
  const args = [`spCode: ${q(s.spCode)}`, `spSysId: ${q(s.spSysId)}`,
    `serviceCode: ${q((s.serviceCode || '').trim())}`]
    .concat(reason.trim() ? [`reason: ${q(reason.trim())}`] : []).join(', ');
  return mutate('saveGepgSettings', args, ACTION_TYPE.SAVE_GEPG_SETTINGS, clientMutationLabel);
}

const requestArgs = (status, fsp, limit, offset) => [
  `offset: ${offset}`, `limit: ${limit}`, status && `status: ${gqlText(status)}`, fsp && `fsp: ${gqlText(fsp)}`,
].filter(Boolean).join(', ');

export function fetchGepgRequests(status, fsp, limit = 20, offset = 0) {
  return graphql(`query { gepgVerificationRequests(${requestArgs(status, fsp, limit, offset)}) }`,
    ACTION_TYPE.FETCH_GEPG_REQUESTS);
}

export function fetchGepgItems(accVerifId, { offset = 0, limit = 100, search = '', decision = '' } = {}) {
  return graphql(
    `query { gepgVerificationItems(accVerifId: "${formatGQLString(accVerifId)}", offset: ${offset}, limit: ${limit}, search: "${formatGQLString(search)}", decision: "${formatGQLString(decision)}") }`,
    ACTION_TYPE.FETCH_GEPG_ITEMS,
  );
}

export function exportGepgItems(accVerifId, { search = '', decision = '' } = {}) {
  return graphql(
    `query { gepgVerificationItemsExport(accVerifId: "${formatGQLString(accVerifId)}", `
    + `search: "${formatGQLString(search)}", decision: "${formatGQLString(decision)}") }`,
    ACTION_TYPE.EXPORT_GEPG_ITEMS,
  );
}

export function releaseGepgVerification(accVerifId, clientMutationLabel) {
  return mutate('releaseGepgVerification', `accVerifId: "${formatGQLString(accVerifId)}"`,
    ACTION_TYPE.RELEASE_GEPG_VERIFICATION, clientMutationLabel);
}

export function resendGepgVerification(accVerifId, clientMutationLabel) {
  return mutate('resendGepgVerification', `accVerifId: "${formatGQLString(accVerifId)}"`,
    ACTION_TYPE.RESEND_GEPG_VERIFICATION, clientMutationLabel);
}

export function fetchTipsSettings() {
  return graphql('query { tipsSettings tipsReadiness }', ACTION_TYPE.FETCH_TIPS_SETTINGS);
}

export function fetchTipsChanges() {
  return graphql('query { museChangeRequests(kinds: ["TIPS_SETTINGS"], limit: 500) }', ACTION_TYPE.FETCH_TIPS_CHANGES);
}

export function saveTipsSettings(s, clientMutationLabel, reason = '') {
  const q = gqlText;
  const text = ['sender', 'receiver', 'summaryIdentifierType',
    'summaryIdentifier', 'summaryFspCode', 'verificationRoute'];
  const args = text.map((k) => `${k}: ${q((s[k] || '').trim())}`)
    .concat([`fspCodes: ${q(JSON.stringify(s.fspCodes || {}))}`])
    .concat(reason.trim() ? [`reason: ${q(reason.trim())}`] : []).join(', ');
  return mutate('saveTipsSettings', args, ACTION_TYPE.SAVE_TIPS_SETTINGS, clientMutationLabel);
}

export function fetchTipsRequests(status, fsp, limit = 20, offset = 0) {
  return graphql(`query { tipsLookupRequests(${requestArgs(status, fsp, limit, offset)}) }`,
    ACTION_TYPE.FETCH_TIPS_REQUESTS);
}

export function fetchTipsItems(msgId, { offset = 0, limit = 100, search = '' } = {}) {
  return graphql(
    `query { tipsLookupItems(msgId: "${formatGQLString(msgId)}", offset: ${offset}, limit: ${limit}, `
    + `search: "${formatGQLString(search)}") }`,
    ACTION_TYPE.FETCH_TIPS_ITEMS,
  );
}

export function releaseTipsLookup(msgId, clientMutationLabel) {
  return mutate('releaseTipsLookup', `msgId: "${formatGQLString(msgId)}"`,
    ACTION_TYPE.RELEASE_TIPS_LOOKUP, clientMutationLabel);
}

export function resendTipsLookup(msgId, clientMutationLabel) {
  return mutate('resendTipsLookup', `msgId: "${formatGQLString(msgId)}"`,
    ACTION_TYPE.RESEND_TIPS_LOOKUP, clientMutationLabel);
}

export const cancelMuseChange = (changeId, clientMutationLabel) => mutate(
  'cancelMuseChange', `changeId: "${changeId}"`, ACTION_TYPE.MUSE_CHANGE_DECISION, clientMutationLabel,
);

export function saveFspMapping(m, clientMutationLabel) {
  const args = [`fspName: "${formatGQLString(m.fspName)}"`, `fspCode: "${formatGQLString(m.fspCode)}"`]
    .concat(m.uuid ? [`uuid: "${m.uuid}"`] : []).join(', ');
  const mutation = formatMutation('saveFspMapping', args, clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_SAVE_FSP_MAPPING_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

export function deleteFspMappings(uuids, clientMutationLabel) {
  const mutation = formatMutation('deleteFspMapping',
    `uuids: [${uuids.map((u) => `"${u}"`).join(',')}]`, clientMutationLabel);
  return graphql(mutation.payload, ['TASAF_PAYMENT_MUTATION_REQ',
    'TASAF_PAYMENT_DELETE_FSP_MAPPING_RESP', 'TASAF_PAYMENT_MUTATION_ERR'],
  { clientMutationId: mutation.clientMutationId, clientMutationLabel });
}

// ─── Payroll query (read-only, generation stepper) ─────────────────────────────

// Everything a payment window would submit for sign-off, across its approved payrolls.
export function fetchWindowPreview(paymentCycleId, batchType) {
  return graphql(
    `{ paylistGenerationPreview(paymentCycleId: "${paymentCycleId}", batchType: "${batchType}") }`,
    ACTION_TYPE.GENERATION_PREVIEW,
  );
}

function jsonQuery(field, args = '') {
  return async (dispatch) => {
    const r = await dispatch(graphql(`{ ${field}${args} }`, ACTION_TYPE.WINDOW_SIGNOFF));
    if (!r || r.error) return { error: true };
    return { data: parseJson(r.payload?.data?.[field]) };
  };
}

export const fetchWindowsToSign = (counts = true) => jsonQuery('windowsToSign', counts ? '' : '(counts: false)');
export const fetchWindowSignoffSummary = (id) => jsonQuery('windowSignoffSummary', `(paymentCycleId: "${id}")`);
export const fetchDisbursementsAwaitingRelease = () => jsonQuery('disbursementsAwaitingRelease');
export const fetchDisbursementHoldOptions = (id) => jsonQuery('disbursementHoldOptions', `(disbursementId: "${id}")`);
export const fetchDisbursementReturns = (id) => jsonQuery('disbursementReturns', `(disbursementId: "${id}")`);

export function submitWindowForSignoff(paymentCycleId, clientMutationLabel) {
  const mutation = formatMutation('submitWindowForSignoff', `paymentCycleId: "${paymentCycleId}"`, clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.DISBURSEMENT_ACTION));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    // A 50,000-payee window takes minutes on the worker: wait up to ~30 min; still RECEIVED means still running.
    const log = await waitForMutationLog(dispatch, mutation.clientMutationId, { attempts: 380, maxDelay: 5000 });
    return log || { status: MUTATION_RECEIVED };
  };
}

export function fetchDisbursementReport(disbursementId) {
  return graphql(`{ disbursementReport(disbursementId: "${disbursementId}") }`, ACTION_TYPE.DISBURSEMENT_REPORT);
}

export function exportDisbursement(disbursementId) {
  return graphql(`{ disbursementExport(disbursementId: "${disbursementId}") }`, ACTION_TYPE.DISBURSEMENT_EXPORT);
}

export function fetchPayrolls(params = []) {
  const payload = formatPageQueryWithCount(
    'payroll',
    params,
    PAYROLL_PICKER_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_PAYROLLS);
}

// uuid === id for HistoryModels, and the `id` exact filter accepts the raw UUID.
export function fetchPaylistHeader(paylistUuid) {
  const payload = formatPageQueryWithCount('paylist', [`id: "${paylistUuid}"`], PAYLIST_HEADER_PROJECTION());
  return graphql(payload, ACTION_TYPE.GET_PAYLIST_HEADER);
}

// One paylist with its rich payroll, for the paylist PDF export.
export function fetchPaylistForExport(paylistUuid) {
  const payload = formatPageQueryWithCount(
    'paylist',
    [`id: "${paylistUuid}"`],
    PAYLIST_EXPORT_PROJECTION(),
  );
  const withRows = `${payload.slice(0, payload.lastIndexOf('}'))} paylistPdfRows(paylistUuid: "${paylistUuid}") paylistPdfBreakdown(paylistUuid: "${paylistUuid}") }`;
  return graphql(withRows, ACTION_TYPE.GET_PAYLIST_EXPORT);
}

// ─── PaymentAccount mutations ─────────────────────────────────────────────────

export function createPaymentAccount(account, clientMutationLabel) {
  const mutation = formatMutation(
    'createPaymentAccount',
    formatPaymentAccountGQL(account),
    clientMutationLabel,
  );
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.CREATE_PAYMENT_ACCOUNT), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.CREATE_PAYMENT_ACCOUNT, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

export function updatePaymentAccount(account, clientMutationLabel) {
  const mutation = formatMutation(
    'updatePaymentAccount',
    formatPaymentAccountGQL(account),
    clientMutationLabel,
  );
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.UPDATE_PAYMENT_ACCOUNT), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.UPDATE_PAYMENT_ACCOUNT, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

export function deletePaymentAccount(account, clientMutationLabel) {
  const mutation = formatMutation(
    'deletePaymentAccount',
    `ids: ["${account.uuid}"]`,
    clientMutationLabel,
  );
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.DELETE_PAYMENT_ACCOUNT), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.DELETE_PAYMENT_ACCOUNT, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

// ─── Verification mutations ───────────────────────────────────────────────────

export function runVerification(accountUuids, clientMutationLabel, beforeFirstPayment = false) {
  const ids = accountUuids.map((id) => `"${id}"`).join(', ');
  const mutation = formatMutation(
    'runVerification',
    `accountUuids: [${ids}]${beforeFirstPayment ? ', beforeFirstPayment: true' : ''}`,
    clientMutationLabel,
  );
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.RUN_VERIFICATION), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.RUN_VERIFICATION, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

export function runBatchVerification(filters, clientMutationLabel) {
  const parts = [];
  if (filters.benefitPlanId) parts.push(`benefitPlanId: "${filters.benefitPlanId}"`);
  if (filters.fspType) parts.push(`fspType: "${filters.fspType}"`);
  if (filters.fspNameIcontains) parts.push(`fspNameIcontains: "${formatGQLString(filters.fspNameIcontains)}"`);
  if (filters.accountNumberIcontains) {
    parts.push(`accountNumberIcontains: "${formatGQLString(filters.accountNumberIcontains)}"`);
  }
  // Location is the legacy integer PK, so unquoted.
  if (filters.locationId) parts.push(`locationId: ${filters.locationId}`);
  if (filters.rerun !== undefined) parts.push(`rerun: ${filters.rerun}`);
  if (filters.beforeFirstPayment) parts.push('beforeFirstPayment: true');
  const mutation = formatMutation('runBatchVerification', parts.join(', '), clientMutationLabel);
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.RUN_BATCH_VERIFICATION), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.RUN_BATCH_VERIFICATION, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

export function approvePaymentAccounts(accountUuids, approved, reviewNotes, clientMutationLabel) {
  const ids = accountUuids.map((id) => `"${id}"`).join(', ');
  const mutation = formatMutation(
    'approvePaymentAccounts',
    `accountUuids: [${ids}], approved: ${approved}${reviewNotes ? `, reviewNotes: "${formatGQLString(reviewNotes)}"` : ''}`,
    clientMutationLabel,
  );
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.APPROVE_ACCOUNTS), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.APPROVE_ACCOUNTS, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

// ─── Pre-audit mutations ──────────────────────────────────────────────────────

export function runBatchPreAudit(filters, clientMutationLabel) {
  const parts = [];
  if (filters.benefitPlanId) parts.push(`benefitPlanId: "${filters.benefitPlanId}"`);
  if (filters.fspType) parts.push(`fspType: "${filters.fspType}"`);
  // Location is the legacy integer PK, so unquoted.
  if (filters.locationId) parts.push(`locationId: ${filters.locationId}`);
  if (filters.rerun !== undefined) parts.push(`rerun: ${filters.rerun}`);
  if (filters.allHouseholds) parts.push('allHouseholds: true');
  if (filters.paymentCycleId) parts.push(`paymentCycleId: "${filters.paymentCycleId}"`);
  const mutation = formatMutation('runBatchPreAudit', parts.join(', '), clientMutationLabel);
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.RUN_BATCH_PRE_AUDIT), ERROR(ACTION_TYPE.MUTATION)],
    { actionType: ACTION_TYPE.RUN_BATCH_PRE_AUDIT, clientMutationId: mutation.clientMutationId, clientMutationLabel },
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export function fetchMusePaylistPreview(paylistUuid, sampleRows = 20) {
  return graphql(
    `{ paylistMusePreview(paylistUuid: "${paylistUuid}", sampleRows: ${sampleRows}) }`,
    ACTION_TYPE.MUSE_PAYLIST_PREVIEW,
  );
}

// Read-only: the GovESB messages "Verify all matching" would publish for these filters.
export function fetchVerificationPreview(filters, sampleRows = 20) {
  const args = [`sampleRows: ${sampleRows}`];
  if (filters.fspType) args.push(`fspType: "${filters.fspType}"`);
  if (filters.fspNameIcontains) args.push(`fspNameIcontains: "${formatGQLString(filters.fspNameIcontains)}"`);
  if (filters.accountNumberIcontains) {
    args.push(`accountNumberIcontains: "${formatGQLString(filters.accountNumberIcontains)}"`);
  }
  if (filters.locationId) args.push(`locationId: ${filters.locationId}`);
  if (filters.beforeFirstPayment) args.push('beforeFirstPayment: true');
  return graphql(`{ verificationBatchPreview(${args.join(', ')}) }`, ACTION_TYPE.VERIFICATION_PREVIEW);
}

export function fetchDashboardCounts() {
  // Single backend-aggregated summary: per-status counts for accounts, plus
  // per-paylist-status counts, beneficiaries and summed amounts, and two totals.
  const payload = `{
    paymentDashboardSummary {
      accounts { status count }
      paylists { status count beneficiaries amount }
      totalAccounts
      totalPaylists
      inProcessAmount
      paidAmount
    }
  }`;
  return graphql(payload, ACTION_TYPE.FETCH_DASHBOARD_COUNTS);
}

export function fetchAccountStatusCounts() {
  return graphql('{ paymentAccountStatusCounts { status count } }', ACTION_TYPE.FETCH_ACCOUNT_STATUS_COUNTS);
}

// ─── Paylist mutations ────────────────────────────────────────────────────────

const MUTATION_LOG_QUERY = (clientMutationId) => `query { mutationLogs(clientMutationId: "${clientMutationId}") `
  + '{ edges { node { status error } } } }';
const MUTATION_RECEIVED = 0;
const MUTATION_POLL_ATTEMPTS = 60;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function waitForMutationLog(dispatch, clientMutationId, { attempts = MUTATION_POLL_ATTEMPTS, maxDelay = 2000 } = {}) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    // eslint-disable-next-line no-await-in-loop
    const response = await dispatch(graphql(MUTATION_LOG_QUERY(clientMutationId), ACTION_TYPE.PAYLIST_ACTION_LOG));
    const log = response?.payload?.data?.mutationLogs?.edges?.[0]?.node;
    if (response?.error || (log && log.status !== MUTATION_RECEIVED)) return log || null;
    // eslint-disable-next-line no-await-in-loop
    await sleep(Math.min(250 * (attempt + 1), maxDelay));
  }
  return null;
}

// Resolves once the run has finished, with { error } or the run's { passed, failed } counts.
export function runPreAudit(accountUuids, clientMutationLabel) {
  const ids = accountUuids.map((id) => `"${id}"`).join(', ');
  const mutation = formatMutation('runPreAudit', `accountUuids: [${ids}]`, clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(
      mutation.payload,
      [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.RUN_PRE_AUDIT), ERROR(ACTION_TYPE.MUTATION)],
      { actionType: ACTION_TYPE.RUN_PRE_AUDIT, clientMutationId: mutation.clientMutationId, clientMutationLabel },
    ));
    if (!sent || sent.error) return { error: true };
    const log = await waitForMutationLog(dispatch, mutation.clientMutationId);
    if (log?.error) return { error: true };
    const response = await dispatch(graphql(
      `query { preAuditOutcome(clientMutationId: "${formatGQLString(mutation.clientMutationId)}") }`,
      ACTION_TYPE.PRE_AUDIT_OUTCOME,
    ));
    const raw = response?.payload?.data?.preAuditOutcome;
    try { return (typeof raw === 'string' ? JSON.parse(raw) : raw) || {}; } catch (e) { return {}; }
  };
}

export function fetchVerificationOutcome(clientMutationId) {
  return async (dispatch) => {
    await waitForMutationLog(dispatch, clientMutationId);
    const response = await dispatch(graphql(
      `query { verificationOutcome(clientMutationId: "${formatGQLString(clientMutationId)}") }`,
      ACTION_TYPE.VERIFICATION_OUTCOME,
    ));
    const raw = response?.payload?.data?.verificationOutcome;
    if (!raw) return null;
    try { return typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return null; }
  };
}

function runPaylistAction(kind, paylistUuid, clientMutationLabel, extra = '') {
  const mutation = formatMutation(kind, `paylistUuid: "${paylistUuid}"${extra}`, clientMutationLabel);
  const meta = { kind, paylistUuid, clientMutationId: mutation.clientMutationId, clientMutationLabel };
  return async (dispatch) => {
    dispatch({ type: REQUEST(ACTION_TYPE.PAYLIST_ACTION), meta });
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.PAYLIST_ACTION_SEND, meta));
    if (!sent || sent.error) {
      dispatch({ type: ERROR(ACTION_TYPE.PAYLIST_ACTION), payload: sent?.payload, meta });
      return;
    }
    const log = await waitForMutationLog(dispatch, meta.clientMutationId);
    dispatch({ type: SUCCESS(ACTION_TYPE.PAYLIST_ACTION), payload: log, meta });
  };
}

// ─── Returned disbursements (PCT-M) ──────────────────────────────────────────
export function fetchReturnedDisbursements() {
  return graphql(
    '{ disbursement(status: RETURNED, orderBy: ["-submitted_at"]) { edges { node { '
    + 'id uuid code submittedAt totals returned payroll { id name } paymentCycle { id code } } } } }',
    ACTION_TYPE.RETURNED_DISBURSEMENTS,
  );
}

export function fetchDisbursementPayees(disbursementId, params = []) {
  const payload = formatPageQueryWithCount(
    'paylistItem',
    [`disbursementId: "${disbursementId}"`, 'status: PENDING', ...params],
    ['id', 'uuid', 'amount', 'payeeCode', 'paylist { id batchType }',
      'paymentAccount { id accountNumber accountName fspName groupBeneficiary { id group { id code } } }'],
  );
  return graphql(payload, ACTION_TYPE.DISBURSEMENT_PAYEES);
}

export function fetchDisbursementFlagged(disbursementId) {
  return graphql(`{ disbursementFlaggedPayees(disbursementId: "${disbursementId}") }`, ACTION_TYPE.DISBURSEMENT_FLAGGED);
}

export function runDisbursementAction(
  kind, disbursementId, clientMutationLabel, {
    reason, itemUuids, districtIds, hhids,
  } = {},
) {
  const parts = [`disbursementId: "${disbursementId}"`];
  if (reason) parts.push(`reason: "${formatGQLString(reason)}"`);
  if (itemUuids) parts.push(`itemUuids: [${itemUuids.map((id) => `"${id}"`).join(', ')}]`);
  if (districtIds?.length) parts.push(`districtIds: [${districtIds.map(Number).join(', ')}]`);
  if (hhids?.length) parts.push(`hhids: [${hhids.map((h) => `"${formatGQLString(h)}"`).join(', ')}]`);
  const mutation = formatMutation(kind, parts.join(', '), clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.DISBURSEMENT_ACTION));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function reviewPaymentAccount(accountUuid, approved, reviewNotes, clientMutationLabel) {
  const notes = reviewNotes ? `, reviewNotes: "${formatGQLString(reviewNotes)}"` : '';
  const mutation = formatMutation(
    'approvePaymentAccounts',
    `accountUuids: ["${accountUuid}"], approved: ${approved}${notes}`,
    clientMutationLabel,
  );
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.REVIEW_ACCOUNT));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function decideUnappliedPayment(itemUuid, action, note, clientMutationLabel) {
  const args = [`itemUuid: "${itemUuid}"`, `action: "${action}"`];
  if (note) args.push(`note: ${gqlText(note)}`);
  const mutation = formatMutation('decideUnappliedPayment', args.join(', '), clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.DECIDE_UNAPPLIED));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

const UNAPPLIED_BULK_FILTERS = ['hhid', 'fspName', 'accountNumber', 'batchReference', 'locationId', 'reason',
  'suggested', 'paymentCycleId'];

export const unappliedBulkFilters = (params) => (params || [])
  .filter((p) => UNAPPLIED_BULK_FILTERS.includes(String(p).split(':')[0].trim()));

const unappliedBulkArgs = (scope) => (scope.itemUuids
  ? [`itemUuids: [${scope.itemUuids.map((u) => JSON.stringify(u)).join(', ')}]`]
  : scope.filters || []);

const parseJson = (raw) => {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return null; }
};

export function fetchUnappliedBulkPreview(action, note, scope) {
  const args = [`action: ${gqlText(action)}`, `note: ${gqlText(note)}`, ...unappliedBulkArgs(scope)];
  return async (dispatch) => {
    const response = await dispatch(graphql(
      `query { unappliedBulkPreview(${args.join(', ')}) }`, ACTION_TYPE.UNAPPLIED_BULK_PREVIEW,
    ));
    return parseJson(response?.payload?.data?.unappliedBulkPreview);
  };
}

export function decideUnappliedPayments(action, note, scope, clientMutationLabel) {
  const args = [`action: ${gqlText(action)}`, `note: ${gqlText(note)}`, ...unappliedBulkArgs(scope)];
  const mutation = formatMutation('decideUnappliedPayments', args.join(', '), clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.DECIDE_UNAPPLIED_BULK));
    if (!sent || sent.error) return { log: { status: null, error: sent?.payload?.message || 'error' } };
    const log = await waitForMutationLog(dispatch, mutation.clientMutationId);
    const response = await dispatch(graphql(
      `query { unappliedBulkOutcome(clientMutationId: ${gqlText(mutation.clientMutationId)}) }`,
      ACTION_TYPE.UNAPPLIED_BULK_OUTCOME,
    ));
    return { log, outcome: parseJson(response?.payload?.data?.unappliedBulkOutcome) };
  };
}

export function fetchUnappliedOverdue() {
  return async (dispatch) => {
    const response = await dispatch(graphql('query { unappliedOverdue }', ACTION_TYPE.UNAPPLIED_OVERDUE));
    return parseJson(response?.payload?.data?.unappliedOverdue);
  };
}

// ─── Bulk account check (CSV, outside the MIS) ─────────────────────────────────

export const ACCOUNT_CHECK_UPLOAD_URL = '/tasaf_payment/account_check/upload/';

export function fetchAccountChecks(params) {
  const payload = formatPageQueryWithCount('accountCheckJob', params, [
    'id', 'uuid', 'source', 'fileName', 'status', 'createdBy', 'rowCount', 'validCount', 'channel', 'createdAt', 'sentAt',
    'finishedAt', 'results',
  ]);
  return graphql(payload, ACTION_TYPE.SEARCH_ACCOUNT_CHECKS);
}

export function fetchAccountCheckSummary(uuid) {
  return graphql(`{ accountCheckSummary(uuid: "${uuid}") }`, ACTION_TYPE.ACCOUNT_CHECK_SUMMARY);
}

export function exportAccountCheck(uuid) {
  return graphql(`{ accountCheckExport(uuid: "${uuid}") }`, ACTION_TYPE.EXPORT_ACCOUNT_CHECK);
}

export function sendAccountCheck(jobUuid, clientMutationLabel, again = false) {
  const mutation = formatMutation(again ? 'resendAccountCheck' : 'sendAccountCheck', `jobUuid: "${jobUuid}"`,
    clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.SEND_ACCOUNT_CHECK));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function fetchAccountCheckAllPreview() {
  return graphql('{ accountCheckAllPreview }', ACTION_TYPE.ACCOUNT_CHECK_ALL_COUNT);
}

export function checkAllAccounts(clientMutationLabel, channel) {
  const mutation = formatMutation('checkAllAccounts', channel ? `channel: "${channel}"` : '', clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.SEND_ACCOUNT_CHECK));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function fetchUnappliedWithdrawalsPending() {
  return graphql('{ unappliedWithdrawalsPending }', ACTION_TYPE.UNAPPLIED_WITHDRAWALS_PENDING);
}

export function fetchUnappliedResendPreview() {
  return graphql('{ unappliedResendPreview }', ACTION_TYPE.UNAPPLIED_RESEND_PREVIEW);
}

export function fetchUnappliedReconciliation(filters) {
  const args = reportFilterArgs(filters);
  return graphql(`{ unappliedReconciliation${args.length ? `(${args.join(', ')})` : ''} }`,
    ACTION_TYPE.UNAPPLIED_RECONCILIATION);
}

export function exportUnappliedReconciliation(filters) {
  const args = reportFilterArgs(filters);
  return graphql(`{ unappliedReconciliationExport${args.length ? `(${args.join(', ')})` : ''} }`,
    ACTION_TYPE.EXPORT_UNAPPLIED_RECONCILIATION);
}

export function createUnappliedResends(clientMutationLabel) {
  const mutation = formatMutation('createUnappliedResends', '', clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.CREATE_UNAPPLIED_RESENDS));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function sendUnappliedWithdrawals(clientMutationLabel) {
  const mutation = formatMutation('sendUnappliedWithdrawals', '', clientMutationLabel);
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.SEND_UNAPPLIED_WITHDRAWALS));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export const approvePaylist = (paylistUuid, label) => runPaylistAction('approvePaylist', paylistUuid, label);
export const submitPaylist = (paylistUuid, label) => runPaylistAction('submitPaylist', paylistUuid, label);
export const moveRejectedToCaseManagement = (paylistUuid, accounts, label) => runPaylistAction(
  'moveRejectedToCaseManagement', paylistUuid, label,
  accounts?.length ? `, accounts: [${accounts.map((a) => `"${formatGQLString(a)}"`).join(', ')}]` : '',
);

export function fetchPaylistMuseLog(paylistUuid) {
  const payload = `{ paylistMuseLog(paylistUuid: "${paylistUuid}", limit: 200) {
    createdAt direction transactionType status attemptNumber msgId museReference esbRequestId
    httpStatusCode itemCount amount benefitCode errorMessage responseBody museFeedback } }`;
  return graphql(payload, ACTION_TYPE.PAYLIST_MUSE_LOG);
}

export function fetchPaylistFspOptions(paylistUuid) {
  return graphql(
    `{ paylistFspOptions(paylistUuid: "${paylistUuid}") { fspCode name names accounts } }`,
    ACTION_TYPE.PAYLIST_FSP_OPTIONS,
  );
}

export function exportUnappliedItems(params) {
  return graphql(`{ unappliedItemsExport(${params.join(', ')}) }`, ACTION_TYPE.EXPORT_UNAPPLIED_ITEMS);
}

export function exportPaylistItems(paylistUuid, filterArgs) {
  const args = [`paylistUuid: "${paylistUuid}"`, ...filterArgs];
  return graphql(`{ paylistItemsExport(${args.join(', ')}) }`, ACTION_TYPE.EXPORT_PAYLIST_ITEMS);
}

export function fetchPaylistBenefitBreakdown(paylistUuid) {
  return graphql(`{ paylistBenefitBreakdown(paylistUuid: "${paylistUuid}") }`, ACTION_TYPE.PAYLIST_BENEFIT_BREAKDOWN);
}

export function exportPaylistBenefitBreakdown(paylistUuid) {
  return graphql(
    `{ paylistBenefitBreakdownExport(paylistUuid: "${paylistUuid}") }`, ACTION_TYPE.EXPORT_PAYLIST_BENEFIT_BREAKDOWN,
  );
}

// ─── Reports (read-only, auditor tab) ──────────────────────────────────────────

export const reportFilterArgs = ({
  paymentCycleUuid, destination, dateFrom, dateTo,
} = {}) => [
  ...(paymentCycleUuid ? [`paymentCycleId: "${paymentCycleUuid}"`] : []),
  ...(destination ? [`destination: "${destination}"`] : []),
  ...(dateFrom ? [`dateFrom: "${dateFrom}"`] : []),
  ...(dateTo ? [`dateTo: "${dateTo}"`] : []),
];

export function fetchEpaymentSummaryByFsp(filters) {
  const args = reportFilterArgs(filters);
  const ROW = `epaymentCode households withdrawalCharges pctPayment childGrant disabilityGrant
    pwpPayment eiPayment hasChild primaryStudent secondaryStudent componentTotal totalPaid items`;
  const payload = `{
    epaymentSummaryByFsp${args.length ? `(${args.join(', ')})` : ''} {
      rows { ${ROW} }
      totals { ${ROW} }
    }
  }`;
  return graphql(payload, ACTION_TYPE.FETCH_EPAYMENT_SUMMARY);
}

export function exportEpaymentSummaryByFsp(filters) {
  const args = reportFilterArgs(filters);
  const payload = `{ epaymentSummaryByFspExport${args.length ? `(${args.join(', ')})` : ''} }`;
  return graphql(payload, ACTION_TYPE.EXPORT_EPAYMENT_SUMMARY);
}

// Items behind one FSP row of the e-Payment summary — the auditor drill-down.
export const EPAYMENT_FSP_ITEM_PROJECTION = () => [
  'id', 'uuid', 'status', 'amount', 'netAmount', 'chargeAmount',
  'settledAt', 'museReference', 'returnReason',
  'paymentAccount { uuid accountNumber accountName fspName fspType }',
  'benefitConsumption { code amount jsonExt individual { firstName lastName } }',
  'paylist { uuid batchType destination }',
];

export function fetchEpaymentFspItems(params = []) {
  const payload = formatPageQueryWithCount(
    'epaymentFspItems',
    params,
    EPAYMENT_FSP_ITEM_PROJECTION(),
  );
  return graphql(payload, ACTION_TYPE.SEARCH_EPAYMENT_FSP_ITEMS);
}

// One beneficiary's full payment history — the third drill-down level.
export function fetchEpaymentBeneficiaryItems(params = []) {
  const payload = formatPageQueryWithCount(
    'epaymentBeneficiaryItems',
    params,
    [
      'id', 'uuid', 'status', 'amount', 'netAmount', 'chargeAmount',
      'settledAt', 'museReference', 'returnReason',
      'benefitConsumption { code amount jsonExt dateDue }',
      'paylist { uuid batchType destination status }',
    ],
  );
  return graphql(payload, ACTION_TYPE.SEARCH_EPAYMENT_BENEFICIARY_ITEMS);
}

// ─── Payment cycle closure ───────────────────────────────────────────────────
export function fetchCycleClosures() {
  return async (dispatch) => {
    const r = await dispatch(graphql('{ cycleClosures }', ACTION_TYPE.CYCLE_CLOSURES));
    if (r?.error || !r?.payload?.data) return null;
    return parseJson(r.payload.data.cycleClosures) || [];
  };
}

export function fetchCycleClosure(paymentCycleId) {
  return async (dispatch) => {
    const r = await dispatch(graphql(
      `{ cycleClosure(paymentCycleId: "${paymentCycleId}") }`, ACTION_TYPE.CYCLE_CLOSURE,
    ));
    if (r?.error || !r?.payload?.data) return null;
    return parseJson(r.payload.data.cycleClosure);
  };
}

export function runCycleClosureAction(kind, paymentCycleId, note, clientMutationLabel) {
  const mutation = formatMutation(
    kind, `paymentCycleId: "${paymentCycleId}", note: "${formatGQLString(note)}"`, clientMutationLabel,
  );
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.CYCLE_CLOSURE_ACTION));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

// ─── PAA district review ─────────────────────────────────────────────────────
export function fetchPaaReviewCycles() {
  return async (dispatch) => {
    const r = await dispatch(graphql('{ paaReviewCycles }', ACTION_TYPE.PAA_REVIEW_CYCLES));
    if (r?.error || !r?.payload?.data) return null;
    return parseJson(r.payload.data.paaReviewCycles) || [];
  };
}

export function fetchPaaReviews(paymentCycleId) {
  return async (dispatch) => {
    const r = await dispatch(graphql(
      `{ paaReviews(paymentCycleId: "${paymentCycleId}") }`, ACTION_TYPE.PAA_REVIEWS,
    ));
    if (r?.error || !r?.payload?.data) return null;
    return parseJson(r.payload.data.paaReviews);
  };
}

export function confirmPaaReview(reviewId, note, exclusions, clientMutationLabel) {
  const mutation = formatMutation(
    'confirmPaaReview',
    `reviewId: "${reviewId}", note: "${formatGQLString(note)}", `
      + `exclusions: ${JSON.stringify(JSON.stringify(exclusions))}`,
    clientMutationLabel,
  );
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.PAA_REVIEW_ACTION));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

export function overridePaaReview(reviewId, reason, clientMutationLabel) {
  const mutation = formatMutation(
    'overridePaaReview', `reviewId: "${reviewId}", reason: "${formatGQLString(reason)}"`, clientMutationLabel,
  );
  return async (dispatch) => {
    const sent = await dispatch(graphql(mutation.payload, ACTION_TYPE.PAA_REVIEW_ACTION));
    if (!sent || sent.error) return { status: null, error: sent?.payload?.message || 'error' };
    return waitForMutationLog(dispatch, mutation.clientMutationId);
  };
}

// ─── Audit reports ───────────────────────────────────────────────────────────
export function fetchAuditReport(kind, { dateFrom, dateTo, search, page, pageSize, exportCsv } = {}) {
  const args = [
    `kind: "${kind}"`,
    dateFrom ? `dateFrom: "${dateFrom}"` : '',
    dateTo ? `dateTo: "${dateTo}"` : '',
    search ? `search: "${formatGQLString(search)}"` : '',
    exportCsv ? 'export: true' : `page: ${page || 0}, pageSize: ${pageSize || 25}`,
  ].filter(Boolean).join(', ');
  return async (dispatch) => {
    const r = await dispatch(graphql(`{ auditReport(${args}) }`, ACTION_TYPE.AUDIT_REPORT));
    if (r?.error || !r?.payload?.data) return null;
    return parseJson(r.payload.data.auditReport);
  };
}

const areaReportArgs = (filters, {
  level, locationUuid, search, status, page, pageSize, exportCsv,
} = {}) => [
  ...reportFilterArgs(filters),
  level ? `level: "${level}"` : '',
  locationUuid ? `locationUuid: "${locationUuid}"` : '',
  search ? `search: "${formatGQLString(search)}"` : '',
  status ? `status: "${status}"` : '',
  exportCsv ? 'export: true' : '',
  page !== undefined && !exportCsv ? `page: ${page || 0}` : '',
  pageSize && !exportCsv ? `pageSize: ${pageSize}` : '',
].filter(Boolean).join(', ');

const areaReport = (field, args) => async (dispatch) => {
  const r = await dispatch(graphql(`{ ${field}${args ? `(${args})` : ''} }`, ACTION_TYPE.AREA_REPORT));
  if (r?.error || !r?.payload?.data) return { error: r?.payload?.errors?.[0]?.message || r?.payload?.message || true };
  return parseJson(r.payload.data[field]);
};

export function fetchGenerationSummary(filters, options) {
  return areaReport('paymentGenerationSummary', areaReportArgs(filters, options));
}

export function fetchDashboardMoney(paymentCycleId) {
  return areaReport('paymentDashboardMoney', paymentCycleId ? `paymentCycleId: "${paymentCycleId}"` : '');
}

export function fetchReconciliationByArea(filters, options) {
  return areaReport('paymentReconciliationByArea', areaReportArgs(filters, options));
}

export function fetchSentReturned(filters, {
  page, pageSize, repliesPage, repliesPageSize, exportPart,
} = {}) {
  const args = [
    ...reportFilterArgs(filters),
    exportPart ? `export: "${exportPart}"` : [
      `page: ${page || 0}`, `pageSize: ${pageSize || 25}`,
      `repliesPage: ${repliesPage || 0}`, `repliesPageSize: ${repliesPageSize || 25}`,
    ].join(', '),
  ].join(', ');
  return areaReport('paymentSentReturned', args);
}

export function fetchPaymentListReport(filters, options) {
  return areaReport('paymentListReport', areaReportArgs(filters, options));
}

export function fetchPaymentSlipRows(filters, { locationUuid, search, status } = {}) {
  return areaReport('paymentSlipReportRows', areaReportArgs(filters, { locationUuid, search, status }));
}

