import React, { useState } from 'react';
import { Button, Typography } from '@material-ui/core';
import SendIcon from '@material-ui/icons/Send';
import { useGraphqlQuery, useModulesManager, useTranslations } from '@openimis/fe-core';

import { MODULE_NAME } from '../../constants';
import { parseJson } from './helpers';
import {
  FindingActionDialog, FindingStatus, OPEN_STATUSES, bullet, useFindingRights,
} from './findingsKit';

export default function useSendToPct(paymentCycleId, toItem, idOf) {
  const modulesManager = useModulesManager();
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const { canSend } = useFindingRights();
  const [selected, setSelected] = useState([]);
  const [clearAll, setClearAll] = useState(0);
  const [sending, setSending] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState(null);
  const { data } = useGraphqlQuery(
    `query ($id: UUID!) { preAuditFindingKeys(paymentCycleId: $id) } # ${nonce}`,
    { id: paymentCycleId },
    { skip: !paymentCycleId },
  );
  const keys = parseJson(data?.preAuditFindingKeys) || {};
  const sentAs = (row) => {
    const item = toItem(row);
    return item && keys[`${item.kind}:${item.key}`]?.status;
  };
  const sendable = selected.filter((row) => !OPEN_STATUSES.includes(sentAs(row)));
  const chosen = new Set(selected.map(idOf));

  const tableProps = canSend ? {
    withSelection: 'multiple', onChangeSelection: setSelected, clearAll, itemIdentifier: idOf,
  } : {};
  const withSelection = (headers, formatters) => (canSend
    ? [['', ...headers, formatMessage('preAudit.finding.col.status')],
      [bullet((row) => chosen.has(idOf(row))), ...formatters, (row) => <FindingStatus status={sentAs(row)} />]]
    : [[...headers, formatMessage('preAudit.finding.col.status')],
      [...formatters, (row) => <FindingStatus status={sentAs(row)} />]]);

  const bar = canSend && (
    <>
      <Button
        size="small"
        variant="contained"
        color="primary"
        startIcon={<SendIcon />}
        disabled={!sendable.length}
        onClick={() => setSending(true)}
      >
        {sendable.length ? formatMessageWithValues('preAudit.finding.sendToPct', { count: sendable.length })
          : formatMessage('preAudit.finding.sendToPctNone')}
      </Button>
      {result && <Typography variant="body2" component="span" style={{ marginLeft: 8 }}>{result}</Typography>}
    </>
  );
  const dialog = sending && (
    <FindingActionDialog
      action="SENT"
      count={sendable.length}
      fields={{ payment_cycle_id: paymentCycleId, items: sendable.map(toItem) }}
      onClose={(sent) => {
        setSending(false);
        if (sent) {
          setResult(formatMessageWithValues(
            sent.already_open ? 'preAudit.finding.sentResultSkipped' : 'preAudit.finding.sentResult',
            { count: sent.sent ?? sendable.length, skipped: sent.already_open },
          ));
          setSelected([]);
          setClearAll((n) => n + 1);
          setNonce((n) => n + 1);
        }
      }}
    />
  );
  return {
    tableProps, withSelection, bar, dialog,
  };
}
