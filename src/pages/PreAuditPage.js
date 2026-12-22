import React, { useState, useRef, useEffect } from 'react';
import { connect, useSelector } from 'react-redux';
import { bindActionCreators } from 'redux';

import { makeStyles } from '@material-ui/styles';
import {
  Grid, Paper, Tab, Typography,
} from '@material-ui/core';
import DoneAllIcon from '@material-ui/icons/DoneAll';

import {
  Helmet,
  Searcher,
  useModulesManager,
  useTranslations,
  useHistory,
  historyPush,
  coreConfirm,
  clearConfirm,
  journalize,
  PublishedComponent,
  useGraphqlQuery,
} from '@openimis/fe-core';

import {
  MODULE_NAME,
  RIGHT_RUN_PRE_AUDIT,
  ROUTE_REF_GROUP,
  DEFAULT_PAGE_SIZE,
  ROWS_PER_PAGE_OPTIONS,
  VERIFICATION_STATUS,
  PRE_AUDIT_TAB_OVERVIEW,
  PRE_AUDIT_TAB_ACCOUNTS,
  PRE_AUDIT_TAB_COMPLIANCE,
  PRE_AUDIT_TAB_DUPLICATES,
  PRE_AUDIT_TAB_EXCEPTIONS,
  PRE_AUDIT_TAB_DATA_UPDATES,
} from '../constants';
import { fetchPaymentAccounts, runPreAudit, runBatchPreAudit } from '../actions';
import PaymentAccountFilter from '../components/PaymentAccountFilter';
import PaaLocationFilter from '../components/PaaLocationFilter';
import PreAuditOverview from '../components/preAudit/PreAuditOverview';
import PreAuditCompliance from '../components/preAudit/PreAuditCompliance';
import PreAuditDuplicates from '../components/preAudit/PreAuditDuplicates';
import PreAuditExceptions from '../components/preAudit/PreAuditExceptions';
import PreAuditDataUpdates from '../components/preAudit/PreAuditDataUpdates';
import { FilterExtrasProvider, withFilterExtras } from '../utils/filterExtras';
import { BULLET_COLUMN, defaultPageStyles } from '../utils/styles';
import { locationPk } from '../utils/location';
import { cycleUuid } from '../components/preAudit/cycleUuid';
import useSelectionBullet from '../components/useSelectionBullet';

const VERIFIED_FILTER = `verificationStatus: ${VERIFICATION_STATUS.VERIFIED}`;

const AccountFilterPane = withFilterExtras(PaymentAccountFilter);

const useStyles = makeStyles((theme) => ({
  ...defaultPageStyles(theme),
  bullets: BULLET_COLUMN,
  paper: theme.paper.paper,
  tableTitle: theme.table.title,
  tabs: { display: 'flex', alignItems: 'center' },
  selectedTab: { borderBottom: '4px solid white' },
  unselectedTab: { borderBottom: '4px solid transparent' },
  windowForm: { padding: theme.spacing(2) },
  runNote: { padding: theme.spacing(1, 2), margin: theme.spacing(0, 0, 1) },
}));

const PRE_AUDIT_REASON_CODES = [
  'NOT_VERIFIED', 'NOT_PRIMARY', 'NO_BENEFICIARY', 'BENEFICIARY_INACTIVE',
  'INVALID_MOBILE_NUMBER', 'FIRST_PAYMENT_CHECK_DUE',
];

function rawPreAuditReasons(row) {
  const raw = row?.jsonExt;
  if (!raw) return [];
  try {
    const ext = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const reasons = ext?.pre_audit_failures;
    return Array.isArray(reasons) ? reasons : [];
  } catch (error) {
    return [];
  }
}

function PreAuditPage({
  fetchPaymentAccounts,
  runPreAudit,
  runBatchPreAudit,
  fetchingPaymentAccounts,
  fetchedPaymentAccounts,
  errorPaymentAccounts,
  paymentAccounts,
  paymentAccountsPageInfo,
  paymentAccountsTotalCount,
  submittingMutation,
  mutation,
  coreConfirm,
  clearConfirm,
  confirmed,
  journalize,
}) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const rights = useSelector((store) => store.core?.user?.i_user?.rights ?? []);
  const history = useHistory();

  const [pendingAudit, setPendingAudit] = useState(null);
  const [runNote, setRunNote] = useState(null);
  const lastFetch = useRef([]);
  const [batchPending, setBatchPending] = useState(false);
  const [location, setLocation] = useState(null);
  const [paymentWindow, setPaymentWindow] = useState(null);
  const [windowLocation, setWindowLocation] = useState(null);
  const windowLocationId = locationPk(windowLocation);
  const windowId = cycleUuid(paymentWindow);
  const batchScope = [windowId && (paymentWindow.code || paymentWindow.name), location?.name].filter(Boolean).join(' · ');
  const asked = new URLSearchParams(history.location.search);
  const askedWindow = /^[0-9a-f-]{36}$/i.test(asked.get('window') || '') ? asked.get('window') : null;
  const [activeTab, setActiveTab] = useState(asked.get('preAudit') || PRE_AUDIT_TAB_OVERVIEW);
  const { data: askedCycle } = useGraphqlQuery(
    `{ paymentCycle(id: "${askedWindow}") { edges { node { id code startDate endDate } } } }`,
    {},
    { skip: !askedWindow || !!paymentWindow },
  );
  useEffect(() => {
    const node = askedCycle?.paymentCycle?.edges?.[0]?.node;
    if (node && !paymentWindow) setPaymentWindow(node);
  }, [askedCycle]);
  const isSelected = (tab) => tab === activeTab;
  const tabStyle = (tab) => (isSelected(tab) ? classes.selectedTab : classes.unselectedTab);
  const onTabChange = (_, tab) => setActiveTab(tab);
  const prevSubmittingMutationRef = useRef();

  useEffect(() => {
    if (pendingAudit) {
      coreConfirm(
        formatMessage('preAudit.confirm.title'),
        formatMessageWithValues('preAudit.confirm.message', { count: pendingAudit.length }),
      );
    }
  }, [pendingAudit]);

  useEffect(() => {
    if (batchPending) {
      coreConfirm(
        formatMessage('preAudit.batch.confirm.title'),
        batchScope
          ? formatMessageWithValues(windowId ? 'preAudit.batch.confirm.messageWindow' : 'preAudit.batch.confirm.message', {
            location: batchScope,
          })
          : formatMessage('preAudit.batch.confirm.messageAll'),
      );
    }
  }, [batchPending]);

  useEffect(() => {
    if (pendingAudit && confirmed) {
      const count = pendingAudit.length;
      setRunNote(formatMessageWithValues('preAudit.run.running', { count }));
      runPreAudit(
        pendingAudit.map((a) => a.uuid),
        formatMessageWithValues('mutation.runPreAuditLabel', { count }),
      ).then((outcome) => {
        if (outcome?.error) setRunNote(formatMessage('preAudit.run.failed'));
        else if (outcome && Number.isInteger(outcome.passed)) {
          setRunNote(formatMessageWithValues('preAudit.run.done', {
            count: outcome.passed + outcome.failed, passed: outcome.passed, failed: outcome.failed,
          }));
        } else setRunNote(null);
        fetchPaymentAccounts(lastFetch.current);
      });
      setPendingAudit(null);
    }
    if (batchPending && confirmed) {
      runBatchPreAudit(
        batchScope
          ? { locationId: locationPk(location), paymentCycleId: windowId, rerun: true }
          : { allHouseholds: true, rerun: true },
        formatMessageWithValues('mutation.runBatchPreAuditLabel', {
          location: batchScope || formatMessage('preAudit.allHouseholds'),
        }),
      );
      setBatchPending(false);
    }
    if (confirmed !== null) { setPendingAudit(null); setBatchPending(false); }
    return () => confirmed && clearConfirm(null);
  }, [confirmed]);

  useEffect(() => {
    if (prevSubmittingMutationRef.current && !submittingMutation) journalize(mutation);
  }, [submittingMutation]);
  useEffect(() => { prevSubmittingMutationRef.current = submittingMutation; });

  const headers = () => [
    formatMessage('paymentAccount.accountNumber'),
    formatMessage('paymentAccount.accountName'),
    formatMessage('paymentAccount.fspType'),
    formatMessage('paymentAccount.fspName'),
    formatMessage('paymentAccount.preAuditStatus'),
    formatMessage('paymentAccount.preAuditReason'),
  ];

  const itemFormatters = () => [
    (row) => row.accountNumber,
    (row) => row.accountName ?? '',
    (row) => formatMessage(`paymentAccount.fspType.${row.fspType}`),
    (row) => row.fspName,
    (row) => (row.preAuditStatus
      ? formatMessage(`paymentAccount.preAuditStatus.${row.preAuditStatus}`)
      : '-'),
    (row) => {
      const reasons = rawPreAuditReasons(row).map((r) => (
        PRE_AUDIT_REASON_CODES.includes(r) ? formatMessage(`preAudit.reason.${r}`) : r
      ));
      return reasons.length ? reasons.join('; ') : '-';
    },
  ];
  const { withBullet, searcherProps: bulletProps } = useSelectionBullet();
  const [bulletHeaders, bulletFormatters] = withBullet(headers, itemFormatters);

  const groupUuidOf = (row) => row?.groupBeneficiary?.group?.uuid ?? null;
  const canOpenGroup = !!modulesManager.getRef(ROUTE_REF_GROUP);
  const openGroup = (row, newTab = false) => {
    const uuid = groupUuidOf(row);
    if (!uuid) return;
    historyPush(modulesManager, history, ROUTE_REF_GROUP, [uuid], newTab);
  };

  const canRun = rights.includes(RIGHT_RUN_PRE_AUDIT);
  const selectionActions = [{
    label: 'tasafPayment.button.runPreAudit',
    enabled: (selection) => selection.length > 0 && !submittingMutation && canRun,
    action: (selection) => setPendingAudit(selection),
  }];
  const searcherActions = [
    {
      label: batchScope
        ? formatMessageWithValues('button.preAuditAreaNamed', { location: batchScope })
        : formatMessage('button.preAuditAll'),
      icon: <DoneAllIcon />,
      onClick: () => setBatchPending(true),
      authorized: !submittingMutation && canRun,
    },
  ];

  return (
    <div className={classes.page}>
      <Helmet title={formatMessage('preAudit.page.title')} />
      <Paper className={classes.paper}>
        <Grid container className={classes.windowForm}>
          <Grid item xs={12} md={4}>
            <PublishedComponent
              pubRef="paymentCycle.PaymentCyclePicker"
              withLabel
              label={formatMessage('preAudit.window')}
              value={paymentWindow}
              onChange={(value) => setPaymentWindow(value)}
            />
          </Grid>
          <Grid item xs={12} md={8}>
            <PaaLocationFilter allowRegion value={windowLocation} onChange={setWindowLocation} />
          </Grid>
        </Grid>
      </Paper>
      <Paper className={classes.paper}>
        <Grid container className={`${classes.tableTitle} ${classes.tabs}`}>
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_OVERVIEW)}
            selected={isSelected(PRE_AUDIT_TAB_OVERVIEW)}
            value={PRE_AUDIT_TAB_OVERVIEW}
            label={formatMessage('preAudit.tab.overview')}
          />
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_ACCOUNTS)}
            selected={isSelected(PRE_AUDIT_TAB_ACCOUNTS)}
            value={PRE_AUDIT_TAB_ACCOUNTS}
            label={formatMessage('preAudit.tab.accounts')}
          />
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_COMPLIANCE)}
            selected={isSelected(PRE_AUDIT_TAB_COMPLIANCE)}
            value={PRE_AUDIT_TAB_COMPLIANCE}
            label={formatMessage('preAudit.tab.compliance')}
          />
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_DUPLICATES)}
            selected={isSelected(PRE_AUDIT_TAB_DUPLICATES)}
            value={PRE_AUDIT_TAB_DUPLICATES}
            label={formatMessage('preAudit.tab.duplicates')}
          />
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_DATA_UPDATES)}
            selected={isSelected(PRE_AUDIT_TAB_DATA_UPDATES)}
            value={PRE_AUDIT_TAB_DATA_UPDATES}
            label={formatMessage('preAudit.tab.dataUpdates')}
          />
          <Tab
            onChange={onTabChange}
            className={tabStyle(PRE_AUDIT_TAB_EXCEPTIONS)}
            selected={isSelected(PRE_AUDIT_TAB_EXCEPTIONS)}
            value={PRE_AUDIT_TAB_EXCEPTIONS}
            label={formatMessage('preAudit.tab.exceptions')}
          />
        </Grid>
        <PublishedComponent
          pubRef="policyHolder.TabPanel"
          module={MODULE_NAME}
          index={PRE_AUDIT_TAB_OVERVIEW}
          value={activeTab}
        >
          <PreAuditOverview paymentWindow={paymentWindow} locationId={windowLocationId} />
        </PublishedComponent>
        <PublishedComponent
          pubRef="policyHolder.TabPanel"
          module={MODULE_NAME}
          index={PRE_AUDIT_TAB_COMPLIANCE}
          value={activeTab}
        >
          {isSelected(PRE_AUDIT_TAB_COMPLIANCE) && <PreAuditCompliance paymentWindow={paymentWindow} locationId={windowLocationId} />}
        </PublishedComponent>
        <PublishedComponent
          pubRef="policyHolder.TabPanel"
          module={MODULE_NAME}
          index={PRE_AUDIT_TAB_DUPLICATES}
          value={activeTab}
        >
          {isSelected(PRE_AUDIT_TAB_DUPLICATES) && <PreAuditDuplicates paymentWindow={paymentWindow} locationId={windowLocationId} />}
        </PublishedComponent>
        <PublishedComponent
          pubRef="policyHolder.TabPanel"
          module={MODULE_NAME}
          index={PRE_AUDIT_TAB_DATA_UPDATES}
          value={activeTab}
        >
          {isSelected(PRE_AUDIT_TAB_DATA_UPDATES) && <PreAuditDataUpdates paymentWindow={paymentWindow} locationId={windowLocationId} />}
        </PublishedComponent>
        <PublishedComponent
          pubRef="policyHolder.TabPanel"
          module={MODULE_NAME}
          index={PRE_AUDIT_TAB_EXCEPTIONS}
          value={activeTab}
        >
          {isSelected(PRE_AUDIT_TAB_EXCEPTIONS) && <PreAuditExceptions paymentWindow={paymentWindow} />}
        </PublishedComponent>
      </Paper>
      <div hidden={!isSelected(PRE_AUDIT_TAB_ACCOUNTS)} className={classes.bullets}>
        {runNote && (
          <Paper className={classes.runNote}><Typography variant="body2">{runNote}</Typography></Paper>
        )}
        <FilterExtrasProvider value={{
          showStatusFilter: false,
          showPreAuditFilter: true,
          showLocationFilter: true,
          allowRegion: true,
          location,
          onChangeLocation: setLocation,
        }}
        >
          <Searcher
            module={MODULE_NAME}
            FilterPane={AccountFilterPane}
            fetch={(params) => {
              lastFetch.current = [...(params || []), VERIFIED_FILTER];
              return fetchPaymentAccounts(lastFetch.current);
            }}
            items={paymentAccounts}
            itemsPageInfo={paymentAccountsPageInfo}
            fetchingItems={fetchingPaymentAccounts}
            fetchedItems={fetchedPaymentAccounts}
            errorItems={errorPaymentAccounts}
            tableTitle={formatMessageWithValues('searcher.results', { totalCount: paymentAccountsTotalCount })}
            headers={bulletHeaders}
            itemFormatters={bulletFormatters}
            rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
            defaultPageSize={DEFAULT_PAGE_SIZE}
            rowIdentifier={(row) => row.id}
            onDoubleClick={canOpenGroup ? openGroup : undefined}
            withSelection="multiple"
            {...bulletProps}
            actions={selectionActions}
            enableActionButtons
            searcherActions={searcherActions}
            searcherActionsPosition="header-right"
          />
        </FilterExtrasProvider>
      </div>
    </div>
  );
}

const mapStateToProps = (state) => ({
  fetchingPaymentAccounts: state.tasafPayment.fetchingPaymentAccounts,
  fetchedPaymentAccounts: state.tasafPayment.fetchedPaymentAccounts,
  errorPaymentAccounts: state.tasafPayment.errorPaymentAccounts,
  paymentAccounts: state.tasafPayment.paymentAccounts,
  paymentAccountsPageInfo: state.tasafPayment.paymentAccountsPageInfo,
  paymentAccountsTotalCount: state.tasafPayment.paymentAccountsTotalCount,
  submittingMutation: state.tasafPayment.submittingMutation,
  mutation: state.tasafPayment.mutation,
  confirmed: state.core.confirmed,
});

const mapDispatchToProps = (dispatch) => bindActionCreators(
  { fetchPaymentAccounts, runPreAudit, runBatchPreAudit, journalize, coreConfirm, clearConfirm },
  dispatch,
);

export default connect(mapStateToProps, mapDispatchToProps)(PreAuditPage);
