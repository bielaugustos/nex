import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBackup, restoreBackup, serializeBackup, validateBackup, MAX_BACKUP_BYTES,
} from '../backup.js';
import { activateStorageScope, scopedStorage } from '../accountStorage32_3_3.js';
import { clearStorageIssue, getStorageIssue } from '../storageHealth.js';
import { useStored } from '../../hooks/useStored.js';
import { createPlanItem } from '../../models/plan.js';
import DataManagement from '../../components/DataManagement.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const accountA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const accountB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const plan = createPlanItem({
  id: 'nx02-task-1', title: 'Tarefa fictícia', notes: '**Revisão** 📝',
  date: '2027-01-01', targetMinutes: 25, priority: 'alta',
  createdAt: 1798761600000, tags: ['teste'], completed: false,
  subtasks: [{ id: 'sub-1', title: 'Etapa fictícia', done: true }],
  noteBlockStyles: [{ type: 'p', content: '**Revisão** 📝', textColor: '#ef4444' }],
});
const backup = (data) => ({ app: 'nexo', version: 1, data });
const put = (store, key, value) => store.setItem('nexo_'+key, JSON.stringify(value));
const get = (store, key) => JSON.parse(store.getItem('nexo_'+key));
let root, host;
const originalConfirm = Object.getOwnPropertyDescriptor(window, 'confirm');
function mockConfirm(value) {
  const mock = vi.fn(() => value);
  Object.defineProperty(window, 'confirm', { configurable: true, writable: true, value: mock });
  return mock;
}
async function mount(Component) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(React.createElement(Component)));
}
async function unmount() {
  if (root) await act(async () => root.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
}
beforeEach(() => {
  localStorage.clear();
  activateStorageScope('guest');
  clearStorageIssue();
});
afterEach(async () => {
  await unmount();
  vi.restoreAllMocks();
  if (originalConfirm) Object.defineProperty(window, 'confirm', originalConfirm);
  else delete window.confirm;
  activateStorageScope('guest');
  localStorage.clear();
  clearStorageIssue();
});

describe('NX-02: persistência, escopo e backup v1', () => {
  it('persiste uma atividade real do modelo após desmontar e remontar o hook', async () => {
    let change, observed;
    function Probe() {
      [observed, change] = useStored('plan-items', []);
      return null;
    }
    await mount(Probe);
    await act(async () => change([plan]));
    expect(get(scopedStorage(), 'plan-items')).toEqual([plan]);
    await unmount();
    await mount(Probe);
    expect(observed).toEqual([plan]);
  });

  it('notifica outro consumidor local da mesma chave', async () => {
    let change, observed;
    function Writer() {
      const [, set] = useStored('plan-items', []);
      change = set;
      return null;
    }
    function Reader() {
      [observed] = useStored('plan-items', []);
      return null;
    }
    function Pair() {
      return React.createElement(React.Fragment, null, React.createElement(Writer), React.createElement(Reader));
    }
    await mount(Pair);
    await act(async () => change([plan]));
    expect(observed).toEqual([plan]);
    expect(get(scopedStorage(), 'plan-items')).toEqual([plan]);
  });

  it('não sobrescreve JSON corrompido ao montar o hook', async () => {
    localStorage.setItem('nexo_plan-items', '{incompleto');
    function Probe() {
      useStored('plan-items', []);
      return null;
    }
    await mount(Probe);
    expect(localStorage.getItem('nexo_plan-items')).toBe('{incompleto');
    expect(getStorageIssue()).toEqual({ key: 'plan-items', reason: 'read' });
  });

  it('faz round-trip JSON de tarefas, notas, páginas, regras e sessões sem perder campos', () => {
    const guest = scopedStorage();
    const original = {
      'plan-items': [plan],
      'diary-entries': [{ id: 'note-1', title: 'Nota fictícia', body: 'Olá 📝', createdAt: 1, updatedAt: 2 }],
      'pages-v1': [{ id: 'page-1', title: 'Página', content: '**Teste**', createdAt: 1, updatedAt: 2 }],
      rules: [{ id: 'rule-1', title: 'Regra fictícia' }],
      sessions: [{ id: 'session-1', minutes: 25, rating: null }],
      'focus-timer': { running: false, seconds: 1500 },
      'focus-daily-goal': 120,
    };
    for (const [key,value] of Object.entries(original)) put(guest,key,value);
    const exported = JSON.parse(serializeBackup(buildBackup(guest)));
    expect(exported.app).toBe('nexo');
    expect(exported.version).toBe(1);
    expect(exported.data).toEqual(original);
    const target = scopedStorage(localStorage, accountA);
    restoreBackup(exported,target);
    expect(buildBackup(target).data).toEqual(original);
    expect(buildBackup(guest).data).toEqual(original);
  });

  it('isola convidado e duas contas na exportação e restauração', () => {
    const guest = scopedStorage(localStorage,'guest');
    const a = scopedStorage(localStorage,accountA);
    const b = scopedStorage(localStorage,accountB);
    put(guest,'plan-items',[{...plan,id:'guest-task'}]);
    put(a,'plan-items',[{...plan,id:'a-task'}]);
    put(b,'plan-items',[{...plan,id:'b-task'}]);
    localStorage.setItem('nexo:account:'+accountA+':secret-fixture','not-exportable');
    expect(buildBackup(a).data['plan-items'][0].id).toBe('a-task');
    expect(Object.keys(buildBackup(a).data)).toEqual(['plan-items']);
    restoreBackup(backup({'plan-items':[plan]}),a);
    expect(get(guest,'plan-items')[0].id).toBe('guest-task');
    expect(get(b,'plan-items')[0].id).toBe('b-task');
    expect(get(a,'plan-items')).toEqual([plan]);
  });

  it('mantém contrato de restore parcial: substitui a chave incluída, preserva as omitidas, reimportação idempotente', () => {
    const store = scopedStorage();
    put(store,'plan-items',[{...plan,id:'old-task'}]);
    put(store,'diary-entries',[{id:'keep-note',body:'preservar'}]);
    const file = backup({'plan-items':[plan]});
    restoreBackup(file,store);
    restoreBackup(file,store);
    expect(get(store,'plan-items')).toEqual([plan]);
    expect(get(store,'diary-entries')).toEqual([{id:'keep-note',body:'preservar'}]);
  });

  it.each([
    ['registro nulo',[null]],
    ['registro primitivo',['texto']],
    ['sem ID',[{title:'sem ID'}]],
    ['ID repetido',[plan,{...plan,title:'duplicado'}]],
    ['ID numérico e textual colidentes',[{id:1},{id:'1'}]],
  ])('rejeita %s antes de qualquer escrita', (_label,items) => {
    const store = scopedStorage();
    put(store,'plan-items',[plan]);
    put(store,'sessions',[{id:'old-session'}]);
    expect(() => restoreBackup(backup({sessions:[{id:'new-session'}],'plan-items':items}),store)).toThrow(/identificador/);
    expect(get(store,'plan-items')).toEqual([plan]);
    expect(get(store,'sessions')).toEqual([{id:'old-session'}]);
  });

  it('preserva registros legados esparsos sem normalização destrutiva', () => {
    const store = scopedStorage();
    const items = [{ id: 'legacy', notes: 'antiga', customField: { retained: true } }];
    restoreBackup(backup({'plan-items':items}),store);
    expect(buildBackup(store).data['plan-items']).toEqual(items);
  });

  it('rejeita JSON cujo tamanho em bytes UTF-8 excede o limite mesmo com menos caracteres', () => {
    const file = backup({'professional-profile':{summary:'é'.repeat(2_600_000)}});
    expect(JSON.stringify(file).length).toBeLessThan(MAX_BACKUP_BYTES);
    expect(() => validateBackup(file)).toThrow(/5 MB/);
    expect(() => serializeBackup(file)).toThrow(/5 MB/);
  });

  it('exporta JSON compacto dentro do limite de bytes aceito pela importação', () => {
    put(scopedStorage(),'plan-items',[plan]);
    const text = serializeBackup(buildBackup());
    expect(new TextEncoder().encode(text).length).toBeLessThan(MAX_BACKUP_BYTES);
    expect(validateBackup(JSON.parse(text))['plan-items']).toEqual([plan]);
  });

  it('reverte escrita parcial e remove chave recém-criada ao simular quota cheia', () => {
    const store = scopedStorage();
    put(store,'sessions',[{id:'previous'}]);
    const wrapper = {
      getItem: store.getItem, removeItem: store.removeItem,
      setItem(key,value) {
        if (key === 'nexo_sessions' && value.includes('new-session')) throw new Error('QuotaExceeded');
        store.setItem(key,value);
      },
    };
    expect(() => restoreBackup(backup({'plan-items':[plan],sessions:[{id:'new-session'}]}),wrapper)).toThrow('QuotaExceeded');
    expect(store.getItem('nexo_plan-items')).toBeNull();
    expect(get(store,'sessions')).toEqual([{id:'previous'}]);
  });
});

describe('NX-02: entrada JSON na interface', () => {
  const changeFile = async (file) => {
    const input = host.querySelector('input[aria-label="Selecionar backup JSON"]');
    expect(input).not.toBeNull();
    Object.defineProperty(input,'files',{ configurable:true, value:[file] });
    await act(async () => input.dispatchEvent(new Event('change',{bubbles:true})));
  };
  it('não confirma nem escreve JSON malformado', async () => {
    const confirm = mockConfirm(true);
    put(scopedStorage(),'plan-items',[plan]);
    await mount(DataManagement);
    await changeFile({ size:2, text:async () => '{x' });
    expect(host.querySelector('[role=status]').textContent).toContain('Falha ao importar');
    expect(confirm).not.toHaveBeenCalled();
    expect(get(scopedStorage(),'plan-items')).toEqual([plan]);
  });

  it('não lê arquivo acima do limite', async () => {
    const read = vi.fn();
    await mount(DataManagement);
    await changeFile({size:MAX_BACKUP_BYTES+1,text:read});
    expect(read).not.toHaveBeenCalled();
    expect(host.querySelector('[role=status]').textContent).toContain('5 MB');
  });

  it('não altera registros quando a confirmação é cancelada', async () => {
    const confirm = mockConfirm(false);
    put(scopedStorage(),'plan-items',[plan]);
    await mount(DataManagement);
    const text = JSON.stringify(backup({'plan-items':[]}));
    await changeFile({size:text.length,text:async () => text});
    expect(confirm).toHaveBeenCalledOnce();
    expect(get(scopedStorage(),'plan-items')).toEqual([plan]);
  });

  it('aborta importação se a conta mudar enquanto o arquivo é lido', async () => {
    const confirm = mockConfirm(true);
    activateStorageScope(accountA);
    put(scopedStorage(),'plan-items',[{...plan,id:'a'}]);
    put(scopedStorage(localStorage,accountB),'plan-items',[{...plan,id:'b'}]);
    await mount(DataManagement);
    let finish;
    const pending = new Promise(resolve => { finish=resolve; });
    await changeFile({size:100,text:() => pending});
    activateStorageScope(accountB);
    await act(async () => finish(JSON.stringify(backup({'plan-items':[plan]}))));
    expect(confirm).not.toHaveBeenCalled();
    expect(get(scopedStorage(localStorage,accountA),'plan-items')[0].id).toBe('a');
    expect(get(scopedStorage(localStorage,accountB),'plan-items')[0].id).toBe('b');
    expect(host.querySelector('[role=status]').textContent).toContain('conta mudou');
  });
});
