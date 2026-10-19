export default function JobSearch({
  onRegisterJob,
  onManageGoals,
  sourceFilters,
  categoryFilters,
  activeSource,
  activeCategory,
  onSourceFilterChange,
  onCategoryFilterChange,
}) {
  return (
    <>
      <div className="nexo-job-search-actions">
        <button type="button" className="nexo-job-search-action" onClick={onRegisterJob}>
          Cadastrar vaga
        </button>
        <button type="button" className="nexo-job-search-action" onClick={onManageGoals}>
          Acompanhar vagas da comunidade
        </button>
      </div>
      <div className="job-filters">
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
