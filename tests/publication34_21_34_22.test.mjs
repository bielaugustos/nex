import test from 'node:test';import assert from 'node:assert/strict';
import {publicationLinkKey34_21,readPublicationLink34_21,storePublicationLink34_21,matchingPublishedPost34_21} from '../src/lib/publicationLink34_21.mjs';
import {normalizeQuota34_19} from '../src/lib/jobQuota34_19.mjs';
const A='06e3891c-4638-41f6-8567-7e880dcdb8c8', B='3ddc30ad-177f-48a6-8a2d-f6da41ce8e81', C='91d6ba38-4ea9-4880-bc1c-61b28a16cb13';
test('link key scoped by owner and job',()=>assert.notEqual(publicationLinkKey34_21(A,B),publicationLinkKey34_21(C,B)));
test('reject invalid identifiers',()=>assert.throws(()=>publicationLinkKey34_21('x',B)));
test('link persistence survives a new read',()=>{const m=new Map();const s={setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)};storePublicationLink34_21(s,A,B,C);assert.equal(readPublicationLink34_21(s,A,B),C);assert.equal(readPublicationLink34_21(s,C,B),null);});
test('server match uses both owner and local id',()=>{const posts=[{owner_id:C,local_record_id:B,id:C},{owner_id:A,local_record_id:B,id:B}];assert.equal(matchingPublishedPost34_21(posts,A,B).id,B);});
test('quota retains server next date',()=>assert.equal(normalizeQuota34_19({used_24h:5,daily_limit:5,next_available_at:'2026-10-23T06:59:53Z'}).remaining,0));
