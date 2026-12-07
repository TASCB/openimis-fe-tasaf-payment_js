import React from 'react';
import { Tab } from '@material-ui/core';
import { PublishedComponent, useTranslations } from '@openimis/fe-core';

import {
  MODULE_NAME,
  WS_TAB_DASHBOARD,
  WS_TAB_VERIFICATION,
  WS_TAB_PRE_AUDIT,
  WS_TAB_GENERATE,
  WS_TAB_PAYLISTS,
  WS_TAB_RETURNS,
  WS_TAB_CHARGES,
  WS_TAB_MUSE,
  WS_TAB_CLOSURE,
  WS_TAB_PAA_REVIEW,
  RIGHT_CLOSURE_VIEW,
  RIGHT_PAA_REVIEW_VIEW,
  RIGHT_DASHBOARD,
  RIGHT_PAYMENT_ACCOUNT_SEARCH,
  RIGHT_PRE_AUDIT_SEARCH,
  RIGHT_GENERATE_PAYLIST,
  RIGHT_PAYLIST_SEARCH,
  RIGHT_RETURN_FEEDBACK,
  RIGHT_WITHDRAWAL_CHARGE_SEARCH,
  RIGHT_MUSE_SETTINGS_SEARCH,
} from '../../constants';

import PaymentDashboardPage from '../../pages/PaymentDashboardPage';
import VerificationResultsPage from '../../pages/VerificationResultsPage';
import PreAuditPage from '../../pages/PreAuditPage';
import PaylistListPage from '../../pages/PaylistListPage';
import WithdrawalChargesPage from '../../pages/WithdrawalChargesPage';
import UnappliedPaymentsPage from '../../pages/UnappliedPaymentsPage';
import IntegrationsPage from '../../pages/IntegrationsPage';
import ClosurePage from '../../pages/ClosurePage';
import PaaReviewPage from '../../pages/PaaReviewPage';
import PaymentGenerationStepper from '../generation/PaymentGenerationStepper';

const hasRight = (rights, right) => !right || (rights ?? []).includes(right);

// ── Tab label factory ─────────────────────────────────────────────────────
const makeTabLabel = (tabValue, messageId, right) => function WorkspaceTabLabel({
  onChange, tabStyle, isSelected, modulesManager, rights,
}) {
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  if (!hasRight(rights, right)) return null;
  return (
    <Tab
      onChange={onChange}
      className={tabStyle(tabValue)}
      selected={isSelected(tabValue)}
      value={tabValue}
      label={formatMessage(messageId)}
    />
  );
};

// ── Tab panel factory ─────────────────────────────────────────────────────
const makeTabPanel = (tabValue, right, PageComponent) => function WorkspaceTabPanel({
  value, rights,
}) {
  return (
    <PublishedComponent
      pubRef="policyHolder.TabPanel"
      module={MODULE_NAME}
      index={tabValue}
      value={value}
    >
      {hasRight(rights, right) && <PageComponent />}
    </PublishedComponent>
  );
};

export const DashboardTabLabel    = makeTabLabel(WS_TAB_DASHBOARD,    'workspace.tab.dashboard',    RIGHT_DASHBOARD);
export const VerificationTabLabel = makeTabLabel(WS_TAB_VERIFICATION, 'workspace.tab.verification', RIGHT_PAYMENT_ACCOUNT_SEARCH);
export const PreAuditTabLabel     = makeTabLabel(WS_TAB_PRE_AUDIT,    'workspace.tab.preAudit',     RIGHT_PRE_AUDIT_SEARCH);
export const GenerateTabLabel     = makeTabLabel(WS_TAB_GENERATE,     'workspace.tab.generate',     RIGHT_GENERATE_PAYLIST);
export const PaylistsTabLabel     = makeTabLabel(WS_TAB_PAYLISTS,     'workspace.tab.paylists',     RIGHT_PAYLIST_SEARCH);
export const ReturnsTabLabel      = makeTabLabel(WS_TAB_RETURNS,      'workspace.tab.returns',      RIGHT_RETURN_FEEDBACK);
export const ChargesTabLabel      = makeTabLabel(WS_TAB_CHARGES,      'workspace.tab.charges',      RIGHT_WITHDRAWAL_CHARGE_SEARCH);
export const MuseTabLabel         = makeTabLabel(WS_TAB_MUSE,         'workspace.tab.integrations', RIGHT_MUSE_SETTINGS_SEARCH);
export const ClosureTabLabel      = makeTabLabel(WS_TAB_CLOSURE,      'workspace.tab.closure',      RIGHT_CLOSURE_VIEW);
export const PaaReviewTabLabel    = makeTabLabel(WS_TAB_PAA_REVIEW,   'workspace.tab.paaReview',    RIGHT_PAA_REVIEW_VIEW);

export const DashboardTabPanel    = makeTabPanel(WS_TAB_DASHBOARD,    RIGHT_DASHBOARD,              PaymentDashboardPage);
export const VerificationTabPanel = makeTabPanel(WS_TAB_VERIFICATION, RIGHT_PAYMENT_ACCOUNT_SEARCH, VerificationResultsPage);
export const PreAuditTabPanel     = makeTabPanel(WS_TAB_PRE_AUDIT,    RIGHT_PRE_AUDIT_SEARCH,       PreAuditPage);
export const GenerateTabPanel     = makeTabPanel(WS_TAB_GENERATE,     RIGHT_GENERATE_PAYLIST,       PaymentGenerationStepper);
export const PaylistsTabPanel     = makeTabPanel(WS_TAB_PAYLISTS,     RIGHT_PAYLIST_SEARCH,         PaylistListPage);
export const ReturnsTabPanel      = makeTabPanel(WS_TAB_RETURNS,      RIGHT_RETURN_FEEDBACK,        UnappliedPaymentsPage);
export const ChargesTabPanel      = makeTabPanel(WS_TAB_CHARGES,      RIGHT_WITHDRAWAL_CHARGE_SEARCH, WithdrawalChargesPage);
export const MuseTabPanel         = makeTabPanel(WS_TAB_MUSE,         RIGHT_MUSE_SETTINGS_SEARCH,   IntegrationsPage);
export const ClosureTabPanel      = makeTabPanel(WS_TAB_CLOSURE,      RIGHT_CLOSURE_VIEW,           ClosurePage);
export const PaaReviewTabPanel    = makeTabPanel(WS_TAB_PAA_REVIEW,   RIGHT_PAA_REVIEW_VIEW,        PaaReviewPage);
