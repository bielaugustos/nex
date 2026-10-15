import React, { useState } from 'react';
import { MagnifyingGlass, MapPin, SlidersHorizontal } from '@phosphor-icons/react';

export default function JobSearch({ query, onQueryChange, location, onLocationChange, onRegisterJob, onManageGoals, filters, activeFilter, onFilterChange }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="search-box">
        <MagnifyingGlass size={18} />
        <input
          aria-label="Buscar vagas"
          placeholder="Cargo, empresa ou palavra-chave"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>
      <div className="search-row">
        <div className="search-box">
          <MapPin size={18} />
          <input
            aria-label="Localização"
            placeholder="Localização ou 'Remoto'"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
          />
        </div>
        <div className="jobs-menu">
          <button
            className={'filter-btn ' + (menuOpen ? 'selected' : '')}
            aria-label="Abrir menu de vagas"
            aria-expanded={menuOpen}
            title="Abrir menu de vagas"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <SlidersHorizontal size={18} />
          </button>
          {menuOpen && (
            <div className="jobs-menu-list">
              <button type="button" onClick={() => { onRegisterJob(); setMenuOpen(false); }}>
                Cadastrar nova vaga
              </button>
              <button type="button" onClick={() => { onManageGoals(); setMenuOpen(false); }}>
                Acompanhar gerenciamento e metas
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="chips job-filters">
        {filters.map((f) => (
          <button
            key={f}
            className={'chip ' + (activeFilter === f ? 'dark' : '')}
            onClick={() => onFilterChange(f)}
          >
            {f}
          </button>
        ))}
      </div>
    </>
  );
}
