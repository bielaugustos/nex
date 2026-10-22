import {
  shareLocal34_11,
  shareWithIdentity34_21 as publishWithIdentity,
} from './communityShare34_11.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function shareWithIdentity34_21(client, job) {
  if (!UUID.test(String(job?.id || ''))) return shareLocal34_11(client, job);
  return publishWithIdentity(client, job);
}
