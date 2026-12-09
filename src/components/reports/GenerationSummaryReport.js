import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Button, Divider, Grid, Paper, Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  ProgressOrError, SearcherPane, SelectInput, Table, useModulesManager, useTranslations,
} from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchGenerationSummary } from '../../actions';
import AreaReportFilters, { EMPTY_AREA_FILTERS, areaFilterArgs, downloadCsv } from './AreaReportFilters';
import PaymentListReport from './PaymentListReport';

const LEVELS = ['region', 'district', 'ward', 'village'];
const COUNTS = ['paylists', 'households', 'payees'];
const MONEY = ['generated', 'charges', 'net'];
const STATUS = ['paid', 'paidAmount', 'pending', 'unapplied', 'withdrawn'];
const FIELD = { paidAmount: 'paid_amount' };
const TOTAL = '__total__';

const useStyles = makeStyles((theme) => ({
  paper: theme.paper.paper,
  item: theme.paper.item,
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  paperHeaderAction: { ...theme.paper.action, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' },
  levelPicker: { minWidth: 160, marginRight: theme.spacing(2) },
  tableWrap: { overflowX: 'auto' },
  total: { fontWeight: 600 },
  areaButton: { padding: 0, minWidth: 0, textTransform: 'none', fontWeight: 500 },
  note: { color: theme.palette.text.secondary, display: 'block', padding: theme.spacing(1, 2) },
}));

const int = (v) => (v ?? 0).toLocaleString();
const money = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
const below = (level) => LEVELS.slice(LEVELS.indexOf(level) + 1);

function GenerationSummaryReport() {
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [draft, setDraft] = useState(EMPTY_AREA_FILTERS);
  const [applied, setApplied] = useState(EMPTY_AREA_FILTERS);
  const [crumbs, setCrumbs] = useState([]);
  const [level, setLevel] = useState('region');
  const [village, setVillage] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const locationUuid = crumbs.length ? crumbs[crumbs.length - 1].uuid : null;
  const filters = areaFilterArgs(applied);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    dispatch(fetchGenerationSummary(filters, { level, locationUuid })).then((result) => {
      if (!live) return;
      if (!result || result.error) setError(formatMessage('areaReport.loadFailed'));
      else setData(result);
    });
    return () => { live = false; };
  }, [JSON.stringify(filters), level, locationUuid]);

  if (village) {
    return (
      <PaymentListReport
        initialFilters={applied}
        location={village}
        onBack={() => setVillage(null)}
      />
    );
  }

  const open = (row) => {
    if (level === 'village') {
      setVillage({ uuid: row.uuid, name: row.area });
      return;
    }
    setCrumbs([...crumbs, { uuid: row.uuid, name: row.area, level }]);
    setLevel(below(level)[0]);
  };
  const goTo = (index) => {
    const kept = crumbs.slice(0, index);
    setCrumbs(kept);
    setLevel(kept.length ? below(kept[kept.length - 1].level)[0] : 'region');
  };
  const exportCsv = async () => {
    setExporting(true);
    const result = await dispatch(fetchGenerationSummary(filters, { level, locationUuid, exportCsv: true }));
    setExporting(false);
    if (result?.csv !== undefined) downloadCsv(result.csv, `payment-generation-${level}.csv`);
    else setError(formatMessage('areaReport.exportFailed'));
  };

  const rows = data?.rows ?? [];
  const totals = data?.totals;
  const items = totals ? [...rows, { ...totals, uuid: TOTAL }] : rows;
  const isTotal = (row) => row.uuid === TOTAL;
  const bold = (row, text) => (isTotal(row) ? <span className={classes.total}>{text}</span> : text);
  const value = (row, key) => row[FIELD[key] || key];
  const levelChoices = below(crumbs.length ? crumbs[crumbs.length - 1].level : null)
    .map((l) => ({ value: l, label: formatMessage(`areaReport.level.${l}`) }));
  const showParent = level !== 'region';

  const headers = [
    `areaReport.level.${level}`,
    ...(showParent ? [`areaReport.parent.${level}`] : []),
    ...[...COUNTS, ...MONEY, ...STATUS].map((c) => `areaReport.col.${c}`),
  ];
  const formatters = [
    (row) => (isTotal(row)
      ? <span className={classes.total}>{formatMessage('report.total')}</span>
      : (
        row.uuid ? (
          <Button size="small" color="primary" className={classes.areaButton} onClick={() => open(row)}>
            {row.area}
          </Button>
        ) : formatMessage('areaReport.noArea')
      )),
    ...(showParent ? [(row) => (isTotal(row) ? '' : row.parent)] : []),
    ...COUNTS.map((c) => (row) => bold(row, int(value(row, c)))),
    ...MONEY.map((c) => (row) => bold(row, money(value(row, c)))),
    ...STATUS.map((c) => (row) => bold(row, c === 'paidAmount' ? money(value(row, c)) : int(value(row, c)))),
  ];
  const aligns = ['left', ...(showParent ? ['left'] : []), ...[...COUNTS, ...MONEY, ...STATUS].map(() => 'right')];

  return (
    <div>
      <SearcherPane
        module={MODULE_NAME}
        filterPane={<AreaReportFilters value={draft} onChange={setDraft} itemClassName={classes.item} />}
        reset={() => { setDraft(EMPTY_AREA_FILTERS); setApplied(EMPTY_AREA_FILTERS); }}
        refresh={() => setApplied({ ...draft })}
      />

      <Paper className={classes.paper}>
        <Grid container alignItems="center" className={classes.paperHeader}>
          <Grid item xs={6} className={classes.paperHeaderTitle}>
            {crumbs.length
              ? formatMessageWithValues('areaReport.summary.headingIn', {
                name: crumbs[crumbs.length - 1].name, level: formatMessage(`areaReport.levels.${level}`), count: rows.length,
              })
              : formatMessageWithValues('areaReport.summary.heading', {
                level: formatMessage(`areaReport.levels.${level}`), count: rows.length,
              })}
          </Grid>
          <Grid item xs={6} className={classes.paperHeaderAction}>
            {levelChoices.length > 1 && (
              <div className={classes.levelPicker}>
                <SelectInput
                  module={MODULE_NAME}
                  label="areaReport.showBy"
                  options={levelChoices}
                  value={level}
                  onChange={(l) => l && setLevel(l)}
                />
              </div>
            )}
            {crumbs.length > 0 && <Button onClick={() => goTo(crumbs.length - 1)}>{formatMessage('areaReport.back')}</Button>}
            <Button color="primary" onClick={exportCsv} disabled={exporting || !rows.length}>
              {formatMessage('report.export')}
            </Button>
          </Grid>
        </Grid>
        <Divider />
        {error && <Typography className={classes.note}>{error}</Typography>}
        <ProgressOrError progress={!data && !error} />
        {data && (
          <div className={classes.tableWrap}>
            <Table
              module={MODULE_NAME}
              headers={headers}
              itemFormatters={formatters}
              items={items}
              aligns={aligns}
              withPagination={false}
            />
          </div>
        )}
        <Typography variant="caption" className={classes.note}>
          {formatMessage(level === 'village' ? 'areaReport.summary.hintVillage' : 'areaReport.summary.hint')}
        </Typography>
      </Paper>
    </div>
  );
}

export default GenerationSummaryReport;
