import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fromLocal34_11,
  shareLocal34_11,
  unshareLocal34_11,
} from '../src/lib/communityShare34_11.mjs';

const uid = 'deedaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const pid = 'deedbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const job = {
  id: 'local-job-frontend-junior',
  title: 'Frontend Junior',
  company: 'Acme',
  location: 'Remoto',
  description: 'Oportunidade com experiência em React e JavaScript, candidatura direta.',
  url: 'https://example.com/jobs',
};

function client(visibility = 'published') {
  return {
    auth: { getUser: async () => ({ data: { user: { id: uid } } }) },
    from: () => ({
      insert: (payload) => ({
        select: () => ({
          single: async () => ({
            data: {
              ...payload,
              id: pid,
              owner_id: uid,
              visibility,
              moderation_status: visibility === 'published' ? 'approved' : 'pending',
            },
            error: null,
          }),
        }),
      }),
      update: (payload) => ({
        eq: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: async () => ({
                data: {
                  ...payload,
                  id: pid,
                  owner_id: uid,
                  visibility: payload.visibility,
                  moderation_status: 'approved',
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
    }),
  };
}

test('validates existing job form', () => assert.equal(fromLocal34_11(job).valid, true));
test('does not publish incomplete jobs', async () => (
  assert.rejects(shareLocal34_11(client(), { ...job, description: 'abc' }))
));
test('tracks public post ID and server decision', async () => {
  assert.deepEqual(await shareLocal34_11(client(), job), {
    id: pid,
    visibility: 'published',
    moderationStatus: 'approved',
  });
});
test('holds reviewed jobs as drafts', async () => {
  assert.equal((await shareLocal34_11(client('draft'), job)).visibility, 'draft');
});
test('authentication is required', async () => {
  await assert.rejects(shareLocal34_11({
    auth: { getUser: async () => ({ data: { user: null } }) },
    from() {
      throw new Error('should not call');
    },
  }, job));
});
