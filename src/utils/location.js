import { decodeId } from '@openimis/fe-core';

// Location pickers return the base64 node id; tasaf_payment's locationId arguments are Int.
export function locationPk(location) {
  const id = location?.id;
  if (id === undefined || id === null || id === '') return null;
  if (/^\d+$/.test(String(id))) return Number(id);
  const pk = Number(decodeId(id));
  return Number.isInteger(pk) ? pk : null;
}
