const validTypes = ['Tempo Integral', 'Tempo Parcial', 'Contrato', 'Freelance'];
const validCategories = ['Logística', 'Operações', 'Tecnologia', 'Design', 'Marketing'];

export function createJob(data) {
  const {
    id,
    title,
    company,
    salary,
    type = 'Tempo Integral',
    location = 'Remoto',
    category = 'Tecnologia',
    verified = false,
  } = data;

  if (!title || typeof title !== 'string') {
    throw new Error('Job requires a valid title');
  }
  if (!company || typeof company !== 'string') {
    throw new Error('Job requires a valid company');
  }
  if (!validTypes.includes(type)) {
    throw new Error(`Invalid job type: ${type}`);
  }
  if (!validCategories.includes(category)) {
    throw new Error(`Invalid category: ${category}`);
  }

  return {
    id: id || Date.now(),
    title: title.trim(),
    company: company.trim(),
    salary,
    type,
    location: location.trim(),
    category,
    verified: Boolean(verified),
  };
}

export function filterJobs(jobs, { query = '', location = '', category = 'all', onlySaved = false, savedIds = [] }) {
  return jobs.filter((j) => {
    const matchesCategory = category === 'all' || j.category === category;
    const matchesSaved = !onlySaved || savedIds.includes(j.id);
    const matchesQuery =
      `${j.title} ${j.company}`.toLowerCase().includes(query.toLowerCase());
    const matchesLocation = j.location
      .toLowerCase()
      .includes(location.toLowerCase());
    return matchesCategory && matchesSaved && matchesQuery && matchesLocation;
  });
}

export { validTypes, validCategories };
