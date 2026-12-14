import React, {useState,useEffect,useRef,useMemo} from 'react';
import {runLocalPipeline} from '../lib/localPipeline.js';
import {scopedStorage} from '../lib/accountStorage32_3_3.js';
import {localDate} from '../models/plan.js';
import './PersonalAnalyticsPanel.css';
const buttonClass='primary diary-data-button nexo-welcome-start-button nexo-welcome-neobrutalist-button';
const duration=s=>Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'min';
export default function PersonalAnalyticsPanel(){
 const [days,setDays]=useState(7);
 const [notice,setNotice]=useState('');
 const heading=useRef(null);
 useEffect(()=>{heading.current?.focus();},[]);
 const today=localDate();
 const store=scopedStorage();
 const keys=['nexo_plan-items','nexo_sessions','nexo_books-library'];
 let raw; try {raw=keys.map(k=>store.getItem(k));} catch {raw=[undefined,undefined,undefined];}
 const [tasks,sessions,books]=raw;
 const result=useMemo(()=>{try{if(tasks===undefined)return null;const snapshot=new Map([['nexo_plan-items',tasks],['nexo_sessions',sessions],['nexo_books-library',books]]);return runLocalPipeline({getItem:k=>snapshot.get(k)??null},today,days);}catch{return null;}},[today,days,tasks,sessions,books]);
 const report=result?.analytics;
 function exportReport(){
  if(!result)return;
  try{
   const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='nexo-analytics-'+result.today+'.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{setNotice('Não foi possível exportar o relatório.');}
 }
 return <div className="nxa-content"><div className="nxa-settings-panel"><section className="diary-data-management nexo-personal-analytics" aria-label="Análise pessoal">
 <h3 ref={heading} tabIndex={-1}>análise pessoal</h3><p className="diary-data-description">indicadores locais de foco e planejamento.</p>
 <div className="session-actions">{[7,30].map(n=><button key={n} type="button" aria-pressed={days===n} className={buttonClass+(days===n?' diary-data-export':'')} onClick={()=>setDays(n)}>{n} dias{days===n?' ✓':''}</button>)}</div>
 {report?<><p className="nexo-analytics-period">{report.daily[0].date} — {report.daily.at(-1).date}</p>
 <div className="nexo-analytics-metrics"><div><strong>{duration(report.seconds)}</strong><small>tempo registrado</small></div><div><strong>{report.count}</strong><small>sessões</small></div><div><strong>{report.activeDays}/{days}</strong><small>dias ativos</small></div><div><strong>{report.completed}/{report.planned}</strong><small>tarefas concluídas</small></div></div>
 <p className="diary-data-description">estado atual das tarefas datadas no período, não histórico de conclusão.</p>
 <h4>tempo por dia</h4>{report.daily.map(d=><div className="nexo-analytics-row" key={d.date}><span>{d.date.slice(5)}</span><progress aria-label={'Tempo em '+d.date} value={d.seconds} max={Math.max(1,...report.daily.map(x=>x.seconds))}/><small>{duration(d.seconds)}</small></div>)}
 <h4>tempo por categoria registrada</h4>{report.categories.map(c=><div className="nexo-analytics-row" key={c.name}><span>{c.name}</span><progress aria-label={c.name} value={c.seconds} max={Math.max(1,report.seconds)}/><small>{duration(c.seconds)}</small></div>)}
 {!report.count&&<p>nenhuma sessão válida no período.</p>}{report.ignoredSessions>0&&<p>sessões inválidas ignoradas: {report.ignoredSessions}</p>}</>:<p role="status">Não foi possível calcular os indicadores locais. Confira a qualidade dos dados.</p>}
 <div className="session-actions"><button type="button" disabled={!result} className={buttonClass+' diary-data-export'} onClick={exportReport}>exportar relatório analítico json</button></div>{notice&&<p role="status">{notice}</p>}
 </section></div></div>;
}
