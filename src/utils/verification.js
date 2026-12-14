export function matchReasonText(attempt, formatMessage, formatMessageWithValues) {
  if (!attempt) return null;
  if (attempt.matchReason === 'ANOTHER_MEMBER') {
    return formatMessageWithValues('nameMatch.reason.ANOTHER_MEMBER', { member: attempt.matchMember || '' });
  }
  if (attempt.matchReason) return formatMessage(`nameMatch.reason.${attempt.matchReason}`);
  return attempt.failureReason || null;
}

const parseExt = (raw) => {
  try { return (typeof raw === 'string' ? JSON.parse(raw) : raw) || {}; } catch (e) { return {}; }
};

// A MUSE batch rejection (jsonExt.muse_rejection) counts until a later name check answers.
export function museRejection(account) {
  const rejection = parseExt(account?.jsonExt).muse_rejection;
  if (!rejection || account?.verificationStatus !== 'MANUAL') return null;
  const latest = account.verificationAttempts?.[0];
  if (!latest) return rejection;
  if (rejection.at) return new Date(rejection.at) > new Date(latest.receivedAt) ? rejection : null;
  return latest.returnedName ? null : rejection;
}

export function reviewReasonText(account, formatMessage, formatMessageWithValues) {
  const rejection = museRejection(account);
  if (rejection) {
    return formatMessageWithValues('review.museRejected', { batch: rejection.batch || '-', reason: rejection.reason || '-' });
  }
  return matchReasonText(account?.verificationAttempts?.[0], formatMessage, formatMessageWithValues)
    || account?.lastFailureReason || null;
}
