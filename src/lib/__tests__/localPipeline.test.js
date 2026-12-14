import {it,expect} from 'vitest';
import {runLocalPipeline} from '../localPipeline.js';
it('reads each collection once and produces aggregate report',()=>{const calls=[];const store={getItem:k=>{calls.push(k);return k==='nexo_sessions'?JSON.stringify([{timestamp:new Date('2026-12-14T12:00:00').getTime(),minutes:10,note:'private'}]):null;}};const r=runLocalPipeline(store,'2026-12-14');expect(calls.length).toBe(3);expect(r.analytics.seconds).toBe(600);expect(JSON.stringify(r)).not.toContain('private');});
it('does not report false zero analytics for unreadable data',()=>{const r=runLocalPipeline({getItem:k=>k==='nexo_sessions'?'broken':null},'2026-12-14');expect(r.analytics).toBeNull();expect(r.quality.counts.sessions).toBeNull();});
