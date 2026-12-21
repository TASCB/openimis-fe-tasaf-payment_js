/* eslint-disable import/prefer-default-export */

import React from 'react';

import AccountBalanceWalletIcon from '@material-ui/icons/AccountBalanceWallet';
import VerifiedUserIcon from '@material-ui/icons/VerifiedUser';

import { FormattedMessage } from '@openimis/fe-core';

import reducer from './reducer';
import messages_en from './translations/en.json';
import {
  VerificationPendingTabLabel,
  VerificationReviewTabLabel,
  VerificationSuccessTabLabel,
  VerificationFailedTabLabel,
  VerificationCheckTabLabel,
  VerificationRequestsTabLabel,
} from './components/VerificationResultsTabLabels';
import VerificationResultsPage from './pages/VerificationResultsPage';
import PreAuditPage from './pages/PreAuditPage';
import PaylistListPage from './pages/PaylistListPage';
import PaylistDetailPage from './pages/PaylistDetailPage';
import UnappliedPaymentsPage from './pages/UnappliedPaymentsPage';
import PaymentDashboardPage from './pages/PaymentDashboardPage';
import TasafPaymentsPage from './pages/TasafPaymentsPage';
import EpaymentSummaryPage from './pages/EpaymentSummaryPage';
import GenerationSummaryReport from './components/reports/GenerationSummaryReport';
import PaymentListReport from './components/reports/PaymentListReport';
import ReconciliationByAreaReport from './components/reports/ReconciliationByAreaReport';
import SentReturnedReport from './components/reports/SentReturnedReport';
import PaymentGenerationStepper from './components/generation/PaymentGenerationStepper';
import { DisbursementSummaryCard, DisbursementTables } from './components/generation/DisbursementReviewPanel';
import DisbursementHoldCard from './components/generation/DisbursementHoldCard';
import DisbursementReturnsCard from './components/generation/DisbursementReturnsCard';
import PaylistItemsActions, { PAYLIST_ITEMS_ACTIONS_KEY } from './components/PaylistItemsActions';
import {
  DashboardTabLabel, VerificationTabLabel, PreAuditTabLabel,
  GenerateTabLabel, PaylistsTabLabel, ReturnsTabLabel,
  DashboardTabPanel, VerificationTabPanel, PreAuditTabPanel,
  GenerateTabPanel, PaylistsTabPanel, ReturnsTabPanel,
  ChargesTabLabel, ChargesTabPanel,
  MuseTabLabel, MuseTabPanel,
  ClosureTabLabel, ClosureTabPanel,
  PaaReviewTabLabel, PaaReviewTabPanel,
} from './components/workspace/WorkspaceTabs';
import { AUDIT_REPORTS } from './components/audit/AuditReport';

import {
  TASAF_PAYMENT_TABS_LABEL_CONTRIBUTION_KEY,
  TASAF_WORKSPACE_TABS_LABEL_CONTRIBUTION_KEY,
  TASAF_WORKSPACE_TABS_PANEL_CONTRIBUTION_KEY,
  RIGHT_PAYMENT_ACCOUNT_SEARCH,
  RIGHT_APPROVE_ACCOUNTS,
  RIGHT_RUN_PRE_AUDIT,
  RIGHT_CLOSURE_VIEW,
  RIGHT_PAA_REVIEW_VIEW,
  RIGHT_AUDIT_REPORTS,
  RIGHT_PAYLIST_SEARCH,
  RIGHT_GENERATE_PAYLIST,
  RIGHT_RETURN_FEEDBACK,
  RIGHT_DASHBOARD,
  RIGHT_REPORTS,
  MODULE_NAME,
} from './constants';

const ROUTE_WORKSPACE        = 'tasafPayment/workspace';
const ROUTE_VERIFICATION     = 'tasafPayment/verificationResults';
const ROUTE_PRE_AUDIT        = 'tasafPayment/preAudit';
const ROUTE_PAYLISTS         = 'tasafPayment/paylists';
const ROUTE_PAYLIST_DETAIL   = 'tasafPayment/paylist/:paylist_uuid';
const ROUTE_BATCH_GENERATION = 'tasafPayment/batchGeneration';
const ROUTE_RETURN_FEEDBACK  = 'tasafPayment/returnFeedback';
const ROUTE_DASHBOARD        = 'tasafPayment/dashboard';

const DEFAULT_CONFIG = {
  translations: [{ key: 'en', messages: messages_en }],
  reducers: [{ key: 'tasafPayment', reducer }],
  refs: [
    { key: 'tasafPayment.route.workspace',           ref: ROUTE_WORKSPACE },
    { key: 'tasafPayment.route.verificationResults', ref: ROUTE_VERIFICATION },
    { key: 'tasafPayment.route.preAudit',            ref: ROUTE_PRE_AUDIT },
    { key: 'tasafPayment.route.paylists',            ref: ROUTE_PAYLISTS },
    { key: 'tasafPayment.route.paylistDetail',       ref: ROUTE_PAYLIST_DETAIL },
    { key: 'tasafPayment.route.batchGeneration',     ref: ROUTE_BATCH_GENERATION },
    { key: 'tasafPayment.route.returnFeedback',      ref: ROUTE_RETURN_FEEDBACK },
    { key: 'tasafPayment.route.dashboard',           ref: ROUTE_DASHBOARD },
  ],
  [TASAF_PAYMENT_TABS_LABEL_CONTRIBUTION_KEY]: [
    VerificationPendingTabLabel, VerificationReviewTabLabel, VerificationFailedTabLabel, VerificationSuccessTabLabel,
    VerificationRequestsTabLabel, VerificationCheckTabLabel,
  ],

  // Consolidated workspace tabs (pipeline order). Other modules can inject tabs here.
  [TASAF_WORKSPACE_TABS_LABEL_CONTRIBUTION_KEY]: [
    DashboardTabLabel, VerificationTabLabel, PreAuditTabLabel, PaaReviewTabLabel,
    GenerateTabLabel, PaylistsTabLabel, ReturnsTabLabel, ClosureTabLabel, ChargesTabLabel, MuseTabLabel,
  ],
  [TASAF_WORKSPACE_TABS_PANEL_CONTRIBUTION_KEY]: [
    DashboardTabPanel, VerificationTabPanel, PreAuditTabPanel, PaaReviewTabPanel,
    GenerateTabPanel, PaylistsTabPanel, ReturnsTabPanel, ClosureTabPanel, ChargesTabPanel, MuseTabPanel,
  ],

  'report.ReportTabs': [
    {
      key: 'payment',
      module: MODULE_NAME,
      label: 'reportTab.payment',
      rights: [RIGHT_REPORTS],
      position: 2,
      reports: [
        { key: 'epaymentByFsp', label: 'reportTab.epaymentByFsp', component: EpaymentSummaryPage },
        { key: 'generationSummary', label: 'reportTab.generationSummary', component: GenerationSummaryReport },
        { key: 'paymentList', label: 'reportTab.paymentList', component: PaymentListReport },
        { key: 'sentReturned', label: 'reportTab.sentReturned', component: SentReturnedReport },
        { key: 'reconciliationByArea', label: 'reportTab.reconciliationByArea', component: ReconciliationByAreaReport },
      ],
    },
    {
      key: 'audit',
      module: MODULE_NAME,
      label: 'reportTab.audit',
      rights: [RIGHT_AUDIT_REPORTS],
      position: 3,
      reports: AUDIT_REPORTS,
    },
  ],
  'core.Router': [
    // Consolidated workspace (single menu entry).
    { path: ROUTE_WORKSPACE,        component: TasafPaymentsPage },
    // Standalone routes kept for deep-linking; paylist detail still needs its own URL.
    { path: ROUTE_VERIFICATION,     component: VerificationResultsPage },
    { path: ROUTE_PRE_AUDIT,        component: PreAuditPage },
    { path: ROUTE_PAYLISTS,         component: PaylistListPage },
    { path: ROUTE_PAYLIST_DETAIL,   component: PaylistDetailPage },
    // Generation now uses the guided stepper (old form component retained but unrouted).
    { path: ROUTE_BATCH_GENERATION, component: PaymentGenerationStepper },
    { path: ROUTE_RETURN_FEEDBACK,  component: UnappliedPaymentsPage },
    { path: ROUTE_DASHBOARD,        component: PaymentDashboardPage },
  ],
  [PAYLIST_ITEMS_ACTIONS_KEY]: [PaylistItemsActions],
  'approval.RequestSummary': [DisbursementSummaryCard],
  'approval.RequestDetail': [DisbursementReturnsCard, DisbursementHoldCard, DisbursementTables],
  'invoice.MainMenu': [
    {
      text: <FormattedMessage module="tasafPayment" id="reportTab.payment" />,
      icon: <AccountBalanceWalletIcon />,
      route: '/reports?tab=payment',
      filter: (rights) => rights.includes(RIGHT_REPORTS),
      id: 'tasafPayment.reportsTab',
    },
    {
      text: <FormattedMessage module="tasafPayment" id="reportTab.audit" />,
      icon: <VerifiedUserIcon />,
      route: '/reports?tab=audit',
      filter: (rights) => rights.includes(RIGHT_AUDIT_REPORTS),
      id: 'tasafPayment.auditReportsTab',
    },
    {
      text: <FormattedMessage module="tasafPayment" id="menu.workspace" />,
      icon: <AccountBalanceWalletIcon />,
      route: `/${ROUTE_WORKSPACE}`,
      filter: (rights) => [
        RIGHT_DASHBOARD, RIGHT_PAYMENT_ACCOUNT_SEARCH, RIGHT_APPROVE_ACCOUNTS,
        RIGHT_RUN_PRE_AUDIT, RIGHT_GENERATE_PAYLIST, RIGHT_PAYLIST_SEARCH, RIGHT_RETURN_FEEDBACK, RIGHT_CLOSURE_VIEW,
        RIGHT_PAA_REVIEW_VIEW,
      ].some((r) => rights.includes(r)),
      id: 'tasafPayment.workspace',
    },
  ],
};

export const TASAFPaymentModule = (cfg) => ({ ...DEFAULT_CONFIG, ...cfg });
