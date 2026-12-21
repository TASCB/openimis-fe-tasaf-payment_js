import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import { Divider, Grid, Paper, Typography } from '@material-ui/core';
import { makeStyles } from '@material-ui/styles';
import { formatDateTimeFromISO, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { fetchDisbursementReturns } from '../../actions';

const DISBURSEMENT_MODEL = 'tasaf_payment.disbursement';

const useStyles = makeStyles((theme) => ({
  paper: { ...theme.paper.paper, margin: 0, marginBottom: theme.spacing(2) },
  paperHeader: theme.paper.header,
  paperHeaderTitle: theme.paper.title,
  body: { padding: theme.spacing(1, 2) },
  entry: {
    padding: theme.spacing(1, 0),
    '&:not(:last-child)': { borderBottom: `1px solid ${theme.palette.divider}` },
  },
  decision: { color: theme.palette.error.main, fontWeight: 500 },
  comment: { whiteSpace: 'pre-wrap', marginTop: theme.spacing(0.5) },
}));

// Earlier rejections and returns of this disbursement, so a signer sees why it came back before.
export default function DisbursementReturnsCard({ request }) {
  const classes = useStyles();
  const dispatch = useDispatch();
  const intl = useIntl();
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const [rows, setRows] = useState([]);
  const id = request?.entityModel === DISBURSEMENT_MODEL ? request.objectId : null;

  useEffect(() => {
    if (id) dispatch(fetchDisbursementReturns(id)).then((r) => setRows(r.data || []));
  }, [id, request?.status]);

  if (!rows.length) return null;

  return (
    <Paper className={classes.paper}>
      <Grid container className={classes.paperHeader}>
        <Grid item xs={12} className={classes.paperHeaderTitle}>
          {formatMessageWithValues('returns.title', { count: rows.length })}
        </Grid>
      </Grid>
      <Divider />
      <div className={classes.body}>
        {rows.map((r) => (
          <div key={`${r.at}-${r.step}`} className={classes.entry}>
            <Typography variant="body2">
              <span className={classes.decision}>{formatMessage(`returns.decision.${r.decision}`)}</span>
              {` · ${r.step} · ${r.by}${r.at ? ` · ${formatDateTimeFromISO(modulesManager, intl, r.at)}` : ''}`}
            </Typography>
            {!!r.comment && (
              <Typography variant="body2" color="textSecondary" className={classes.comment}>{r.comment}</Typography>
            )}
          </div>
        ))}
      </div>
    </Paper>
  );
}
DisbursementReturnsCard.matches = (request) => request?.entityModel === DISBURSEMENT_MODEL && !!request?.objectId;
