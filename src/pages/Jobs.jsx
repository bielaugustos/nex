import React, { useState } from 'react';
import JobSearch from '../components/JobSearch';
import JobCard from '../components/JobCard';
import { useNexo } from '../store/NexoContext';

const jobFilters = ['Todas as Vagas', 'Logística', 'Operações'];

export default function Jobs() {
  const { jobs, setNotice } = useNexo();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [filter, setFilter] = useState('Todas as Vagas');
  const [showAll, setShowAll] = useState(false);

  const filtered = jobs.filter((j) => {
    const matchesCategory = filter === 'Todas as Vagas' || j.category === filter;
    const matchesQuery = `${j.title} ${j.company}`
      .toLowerCase()
      .includes(query.toLowerCase());
    const matchesLocation = j.location
      .toLowerCase()
      .includes(location.toLowerCase());
    return matchesCategory && matchesQuery && matchesLocation;
  });

  const handleApply = (job) => {
    setNotice(`Candidatura para ${job.title}: demonstração local, sem envio externo.`);
  };

  const handleDetails = (job) => {
    setNotice(`${job.title} · ${job.company} · ${job.location}`);
  };

  return (
    <>
      <JobSearch
        query={query}
        onQueryChange={setQuery}
        location={location}
        onLocationChange={setLocation}
        onRegisterJob={() => setNotice('Cadastro de nova vaga: em breve.')}
        onManageGoals={() => setNotice('Gerenciamento e metas: em breve.')}
        filters={jobFilters}
        activeFilter={filter}
        onFilterChange={setFilter}
      />

      <div className="section-head jobs-head">
        <h3>VAGAS EM DESTAQUE</h3>
        <button
          className="text-action"
          onClick={() => setShowAll((x) => !x)}
        >
          {showAll ? 'Ver menos' : 'Ver tudo'}
        </button>
      </div>

      <div className="job-list">
        {filtered.length === 0 ? (
          <p>Nenhuma vaga encontrada.</p>
        ) : (
          filtered.slice(0, showAll ? undefined : 2).map((j) => (
            <JobCard
              key={j.id}
              job={j}
              onApply={() => handleApply(j)}
              onDetails={() => handleDetails(j)}
            />
          ))
        )}
      </div>

      <p className="hint">
        Vagas ilustrativas. Nenhuma candidatura é enviada nesta versão.
      </p>
    </>
  );
}
