export function shouldRemoveLocally34_45({ confirmed, remoteRequired, remoteConfirmed }) {
  return Boolean(confirmed && (!remoteRequired || remoteConfirmed));
}

export function analyzeDeleteFlow34_46(code) {
  const start = code.indexOf('  const remove = async (job) => {');
  const end = code.indexOf('  const share = async (job) => {', start);
  if (start < 0 || end < 0) return { valid: false, reason: 'remove-flow-missing' };
  const flow = code.slice(start, end);
  const tryOffset = flow.indexOf('    try {');
  const premature = flow.slice(0, tryOffset < 0 ? undefined : tryOffset).includes('setJobs(');
  return {
    valid: !premature && flow.includes('deleteOwnedJob34_31(') && flow.includes('removeLocal: async'),
    premature,
  };
}
