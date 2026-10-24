import React from 'react';
import { MagnifyingGlass, MapPin, X } from '@phosphor-icons/react';

export default function JobSearch({
  search = '',
  onSearchChange,
  onRegisterJob,
  onManageGoals,
  sourceFilters,
  categoryFilters,
  activeSource,
  activeCategory,
  onSourceFilterChange,
  onCategoryFilterChange,
  topContent,
  children,
  showActions = true,
  showSourceFilters = true,
  searchPlaceholder = 'buscar cargo, empresa, palavra-chave ou cidade',
}) {
  const [locationMode, setLocationMode] = React.useState(false);

  React.useEffect(() => {
    const timer = setInterval(() => setLocationMode((current) => !current), 4800);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {showActions && (
        <div className="nexo-job-search-actions">
          <button type="button" className="nexo-job-search-action" onClick={onRegisterJob}>
            Cadastrar vaga
          </button>
          <button type="button" className="nexo-job-search-action" onClick={onManageGoals}>
            Vagas da comunidade
          </button>
        </div>
      )}
      {topContent}
      <div className="nexo-job-text-filters" role="search" aria-label="Pesquisar oportunidades">
        <label className="nexo-job-search-field">
          <span className={`nexo-job-search-icon${locationMode ? ' is-location' : ''}`} aria-hidden="true">
            <MagnifyingGlass size={16} />
            <MapPin size={16} />
          </span>
          <span className="nexo-job-search-input-wrap">
            <input
              type="text"
              value={search}
              onChange={(event) => onSearchChange?.(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                requestAnimationFrame(() => {
                  document.getElementById('nexo-opportunities')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                });
              }}
              placeholder={searchPlaceholder}
              aria-label="Buscar oportunidades por cargo, empresa, descrição, localização ou modalidade"
            />
            {search && (
              <button
                type="button"
                className="nexo-job-search-clear"
                onClick={() => onSearchChange?.('')}
                aria-label="Limpar busca"
                title="Limpar busca"
              >
                <X size={15} weight="bold" aria-hidden="true" />
              </button>
            )}
          </span>
        </label>
      </div>
      {children}
      <div className="job-filters">
        {showSourceFilters && (
          <div className="nexo-job-filter-group" aria-label="Filtrar por origem">
            <span className="nexo-job-filter-label">ORIGEM</span>
            <div className="chips">
              {sourceFilters.map((filter) => (
                <button
                  key={filter.value}
                  className={`chip${activeSource === filter.value ? ' selected' : ''}`}
                  type="button"
                  onClick={() => onSourceFilterChange(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="nexo-job-filter-group" aria-label="Filtrar por área">
          <span className="nexo-job-filter-label">ÁREA</span>
          <div className="chips">
            {categoryFilters.map((filter) => (
              <button
                key={filter}
                className={`chip${activeCategory === filter ? ' selected' : ''}`}
                type="button"
                onClick={() => onCategoryFilterChange(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
