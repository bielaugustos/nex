import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { useStored } from '../../hooks/useStored.js';
import { activateStorageScope, scopedStorage } from '../accountStorage32_3_3.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
let root, host;
afterEach(async () => {
  if(root) await act(async()=>root.unmount());
  host?.remove(); root = undefined;
  activateStorageScope('guest'); localStorage.clear();
});
describe('NX-03.1: stale mounted storage consumer', () => {
  it.each([B,'guest'])('blocks stale session writes after switching to %s', async target => {
    localStorage.clear();
    activateStorageScope(A);
    const a = scopedStorage(localStorage,A), b = scopedStorage(localStorage,target);
    const original = JSON.stringify([{id:'a',note:'Nota sintética A'}]);
    const other = JSON.stringify([{id:'b',note:'Nota sintética B'}]);
    a.setItem('nexo_sessions',original); b.setItem('nexo_sessions',other);
    let change, observed;
    function Probe(){ [observed,change] = useStored('sessions',[]); return null; }
    host=document.createElement('div'); document.body.appendChild(host); root=createRoot(host);
    await act(async()=>root.render(React.createElement(Probe)));
    activateStorageScope(target);
    await act(async()=>window.dispatchEvent(new CustomEvent('nexo:stored-change',{detail:{key:'sessions',scope:target,value:JSON.parse(other)}})));
    expect(observed).toEqual(JSON.parse(original));
    await act(async()=>change([{id:'late',note:'Edição antiga'}]));
    expect(a.getItem('nexo_sessions')).toBe(original);
    expect(b.getItem('nexo_sessions')).toBe(other);
  });
});
