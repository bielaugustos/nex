import { auditData } from './dataQuality.js';
import { personalAnalytics } from './personalAnalytics.js';
import { localDate } from '../models/plan.js';
export function runLocalPipeline(store,today=localDate(),days=7){
 const keys=['plan-items','sessions','books-library'];
 const snapshot=new Map(keys.map(k=>['nexo_'+k,store.getItem('nexo_'+k)]));
 const quality=auditData({getItem:k=>snapshot.get(k)??null},today);
 const read=k=>JSON.parse(snapshot.get('nexo_'+k)??'[]');
 const analytics=quality.counts['sessions']===null||quality.counts['plan-items']===null?null:personalAnalytics(read('sessions'),read('plan-items'),today,days);
 return {schemaVersion:1,generatedAt:new Date().toISOString(),today,days,quality,analytics};
}
