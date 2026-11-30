import React, { useCallback } from 'react';
import _debounce from 'lodash/debounce';
import { Grid, withStyles, withTheme } from '@material-ui/core';
import { injectIntl } from 'react-intl';

import {
  SelectInput, TextInput, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME, DEFAULT_DEBOUNCE_TIME } from '../../constants';
import { defaultFilterStyles } from '../../utils/styles';

const STATUSES = ['VALIDATED', 'SENT', 'DONE', 'CANCELLED'];

function AccountCheckFilter({ classes, filters, onChangeFilters }) {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedOnChange = useCallback(
    _debounce((entries) => onChangeFilters(entries), DEFAULT_DEBOUNCE_TIME),
    [onChangeFilters],
  );

  const text = (key, arg, label) => (
    <Grid item xs={12} sm={6} md={3} className={classes.item}>
      <TextInput
        module={MODULE_NAME}
        label={label}
        value={filters?.[key]?.value ?? ''}
        onChange={(val) => {
          const value = (val ?? '').trim().replace(/"/g, '');
          debouncedOnChange([{ id: key, value: val, filter: value ? `${arg}: "${value}"` : '' }]);
        }}
      />
    </Grid>
  );

  const statusOptions = [
    { value: null, label: formatMessage('tooltip.any') },
    ...STATUSES.map((s) => ({ value: s, label: formatMessage(`accountCheck.filter.status.${s}`) })),
  ];

  return (
    <Grid container className={classes.form} alignItems="flex-end">
      {text('fileName', 'fileName_Icontains', 'accountCheck.col.file')}
      <Grid item xs={12} sm={6} md={3} className={classes.item}>
        <SelectInput
          module={MODULE_NAME}
          label="accountCheck.col.status"
          options={statusOptions}
          value={filters?.status?.value ?? null}
          onChange={(val) => onChangeFilters([{ id: 'status', value: val, filter: val ? `status: ${val}` : '' }])}
        />
      </Grid>
      {text('createdBy', 'createdBy_Icontains', 'accountCheck.col.uploadedBy')}
    </Grid>
  );
}

export default injectIntl(withTheme(withStyles(defaultFilterStyles)(AccountCheckFilter)));
