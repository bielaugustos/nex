import { useState } from 'react';
import { NexoGlossIcon, type GlossFinish, type GlossTone } from './NexoGlossIcon';

const actions = [
  { icon: 'focus', label: 'Foco', tone: 'coral' },
  { icon: 'habits', label: 'Regras', tone: 'lime' },
  { icon: 'notes', label: 'Notas', tone: 'tangerine' },
  { icon: 'jobs', label: 'Vagas', tone: 'violet' },
  { icon: 'calendar', label: 'Calendário', tone: 'aqua' },
  { icon: 'search', label: 'Busca', tone: 'rose' },
] as const;

export function NexoGlossShowcase() {
  const [finish, setFinish] = useState<GlossFinish>('candy');
  const [active, setActive] = useState<string>('Foco');
  return (
    <section style={{ padding: 24, color: '#171717', fontFamily: 'DM Sans, sans-serif' }}>
      <h2 style={{ marginBottom: 4 }}>Atalhos do NEXO</h2>
      <p style={{ color: '#767676', marginTop: 0 }}>Toque para selecionar um atalho.</p>
      <label htmlFor="gloss-finish" style={{ display: 'block', marginBottom: 16 }}>
        Acabamento:{' '}
        <select id="gloss-finish" value={finish} onChange={e => setFinish(e.target.value as GlossFinish)}>
          <option value="candy">Candy</option>
          <option value="glass">Glass</option>
          <option value="satin">Satin</option>
          <option value="flat">Flat</option>
        </select>
      </label>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(100px,1fr))', gap: 18, maxWidth: 640 }}>
        {actions.map(({ icon, label, tone }) => (
          <NexoGlossIcon
            key={label}
            icon={icon}
            label={label}
            tone={tone as GlossTone}
            finish={finish}
            selected={active === label}
            showLabel
            size={86}
            onClick={() => setActive(label)}
          />
        ))}
      </div>
      <p role="status" aria-live="polite">Selecionado: {active}</p>
    </section>
  );
}
