import React from 'react';
import { Grid } from '@material-ui/core';
import { PublishedComponent, SelectInput, useModulesManager, useTranslations } from '@openimis/fe-core';

import { DESTINATION_LIST, MODULE_NAME } from '../../constants';
import { cycleUuid } from '../preAudit/cycleUuid';

export const EMPTY_AREA_FILTERS = {
  paymentCycle: null, destination: null, dateFrom: null, dateTo: null,
};

export const areaFilterArgs = (filters) => ({
  paymentCycleUuid: cycleUuid(filters.paymentCycle),
  destination: filters.destination,
  dateFrom: filters.dateFrom,
  dateTo: filters.dateTo,
});

export function downloadCsv(text, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function AreaReportFilters({ value, onChange, itemClassName }) {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(MODULE_NAME, modulesManager);
  const set = (key) => (v) => onChange({ ...value, [key]: v });
  const destinations = [
    { value: null, label: formatMessage('tooltip.any') },
    ...DESTINATION_LIST.map((d) => ({ value: d, label: formatMessage(`paylist.destination.${d}`) })),
  ];
  return (
    <Grid container>
      <Grid item xs={12} sm={6} md={3} className={itemClassName}>
        <PublishedComponent
          pubRef="paymentCycle.PaymentCyclePicker"
          withLabel
          label={formatMessage('report.filter.paymentCycle')}
          value={value.paymentCycle}
          onChange={set('paymentCycle')}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={3} className={itemClassName}>
        <SelectInput
          module={MODULE_NAME}
          label="report.filter.destination"
          options={destinations}
          value={value.destination}
          onChange={set('destination')}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={3} className={itemClassName}>
        <PublishedComponent
          pubRef="core.DatePicker"
          module={MODULE_NAME}
          label="areaReport.generatedFrom"
          value={value.dateFrom}
          {...(value.dateTo ? { maxDate: value.dateTo } : {})}
          onChange={set('dateFrom')}
        />
      </Grid>
      <Grid item xs={12} sm={6} md={3} className={itemClassName}>
        <PublishedComponent
          pubRef="core.DatePicker"
          module={MODULE_NAME}
          label="areaReport.generatedTo"
          value={value.dateTo}
          {...(value.dateFrom ? { minDate: value.dateFrom } : {})}
          onChange={set('dateTo')}
        />
      </Grid>
    </Grid>
  );
}

export default AreaReportFilters;
