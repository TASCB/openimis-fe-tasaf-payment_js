import React, { useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import {
  Button, Checkbox, FormControlLabel, Grid,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  Searcher, formatDateFromISO, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME, DEFAULT_PAGE_SIZE, ROWS_PER_PAGE_OPTIONS } from '../constants';
import { fetchEpaymentFspItems } from '../actions';
import EpaymentBeneficiaryPage from './EpaymentBeneficiaryPage';

const useStyles = makeStyles((theme) => ({
  item: theme.paper.item,
  amount: { fontVariantNumeric: 'tabular-nums' },
  noWrap: { whiteSpace: 'nowrap' },
  nameButton: { padding: 0, minWidth: 0, textTransform: 'none', fontWeight: 500, textAlign: 'left' },
}));

function IncludeUnpaidFilter({ filters, onChangeFilters }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  return (
    <Grid container>
      <Grid item className={classes.item}>
        <FormControlLabel
          label={formatMessage('fspItems.includeUnpaid')}
          control={(
            <Checkbox
              color="primary"
              checked={!!filters.includeUnpaid?.value}
              onChange={(event) => onChangeFilters([{
                id: 'includeUnpaid',
                value: event.target.checked,
                filter: event.target.checked ? 'includeUnpaid: true' : null,
              }])}
            />
          )}
        />
      </Grid>
    </Grid>
  );
}

const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function EpaymentFspItemsPage({
  epaymentCode, onBack, filterArgs = [],
  fspItems, fspItemsPageInfo, fspItemsTotalCount,
  fetchingFspItems, fetchedFspItems, errorFspItems, fetchEpaymentFspItems,
}) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [selectedItem, setSelectedItem] = useState(null);

  if (selectedItem) {
    return (
      <EpaymentBeneficiaryPage
        item={selectedItem}
        onBack={() => setSelectedItem(null)}
      />
    );
  }

  const headers = () => [
    formatMessage('fspItems.beneficiary'),
    formatMessage('fspItems.accountNumber'),
    formatMessage('fspItems.benefitCode'),
    formatMessage('returnFeedback.feedbackType'),
    formatMessage('fspItems.netAmount'),
    formatMessage('fspItems.grossAmount'),
    formatMessage('fspItems.settledAt'),
    formatMessage('fspItems.museReference'),
  ];

  const beneficiaryName = (row) => {
    const individual = row.benefitConsumption?.individual;
    const fromIndividual = [individual?.firstName, individual?.lastName].filter(Boolean).join(' ');
    return fromIndividual || row.paymentAccount?.accountName || '-';
  };

  const itemFormatters = () => [
    (row) => (
      <Button
        size="small"
        color="primary"
        className={classes.nameButton}
        onClick={() => setSelectedItem(row)}
      >
        {beneficiaryName(row)}
      </Button>
    ),
    (row) => row.paymentAccount?.accountNumber ?? '-',
    (row) => row.benefitConsumption?.code ?? '-',
    (row) => formatMessage(`areaReport.status.${row.status}`),
    (row) => <span className={classes.amount}>{money(row.netAmount ?? row.amount)}</span>,
    (row) => <span className={classes.amount}>{money(row.amount)}</span>,
    (row) => (
      <span className={classes.noWrap}>
        {row.settledAt ? formatDateFromISO(modulesManager, null, row.settledAt) : '-'}
      </span>
    ),
    (row) => row.museReference ?? '-',
  ];

  const fetch = (params) => fetchEpaymentFspItems([...(params || []), `epaymentCode: "${epaymentCode}"`, ...filterArgs]);

  return (
    <Searcher
      key={epaymentCode}
      module={MODULE_NAME}
      FilterPane={IncludeUnpaidFilter}
      fetch={fetch}
      items={fspItems}
      itemsPageInfo={fspItemsPageInfo}
      fetchingItems={fetchingFspItems}
      fetchedItems={fetchedFspItems}
      errorItems={errorFspItems}
      tableTitle={formatMessageWithValues('fspItems.searcher.results', {
        code: epaymentCode, totalCount: fspItemsTotalCount,
      })}
      headers={headers}
      itemFormatters={itemFormatters}
      aligns={() => ['left', 'left', 'left', 'left', 'right', 'right', 'left', 'left']}
      rowIdentifier={(row) => row.uuid}
      defaultPageSize={DEFAULT_PAGE_SIZE}
      rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
      defaultOrderBy="-settledAt"
      searcherActions={[{ label: formatMessage('fspItems.back'), onClick: onBack, authorized: true }]}
      searcherActionsPosition="header-right"
    />
  );
}

const mapStateToProps = (state) => ({
  fspItems: state.tasafPayment.fspItems,
  fspItemsPageInfo: state.tasafPayment.fspItemsPageInfo,
  fspItemsTotalCount: state.tasafPayment.fspItemsTotalCount,
  fetchingFspItems: state.tasafPayment.fetchingFspItems,
  fetchedFspItems: state.tasafPayment.fetchedFspItems,
  errorFspItems: state.tasafPayment.errorFspItems,
});

const mapDispatchToProps = (dispatch) => bindActionCreators({ fetchEpaymentFspItems }, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(EpaymentFspItemsPage);
