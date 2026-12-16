// The server sends deletedOn (YYYY-MM-DD) for operators whose device was deleted.
// Labelling the name when rows load covers the table, its search and the Excel export.
export const withDeletedLabel = rows => rows.map(row => row.deletedOn
  ? { ...row, operatorName: `${row.operatorName || row.operatorId} (Deleted ${row.deletedOn})` }
  : row);

// No reports are expected from the deletion date onwards.
export const deletedDayRanges = (devices, toDate) => devices
  .filter(device => device.deletedOn)
  .map(device => ({ operatorId: String(device.operatorId || '').trim(), fromDate: device.deletedOn, toDate }));
