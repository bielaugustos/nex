import React from 'react';
import { localDate } from '../models/plan.js';

const DEFAULTS = {
  q: '',
  period: 'dia',
  date: localDate(),
  status: 'pendentes',
  priority: [],
  maxMinutes: null,
  sort: { key: 'prioridade', dir: 'asc' },
};

const validSortKeys = ['prioridade', 'nome', 'data', 'tempo', 'manual'];
const validDirections = ['asc', 'desc'];

function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '')
    && localDate(`${value}T12:00:00`) === value;
}

function readFilters() {
  const params = new URLSearchParams(window.location.search);
  const period = params.get('period');
  const status = params.get('status');
  const sortKey = params.get('sort');
  const dir = params.get('dir');
  const max = params.get('max');
  const priority = params.get('priority');
  return {
    ...DEFAULTS,
    q: params.get('q') || '',
    period: ['semana', 'mes'].includes(period) ? period : DEFAULTS.period,
    date: isValidDate(params.get('date')) ? params.get('date') : DEFAULTS.date,
    status: ['pendentes', 'concluidas', 'todas', 'vinculadas'].includes(status)
      ? status
      : DEFAULTS.status,
    priority: (priority || '').split(',').filter((item) => ['alta', 'media', 'baixa'].includes(item)),
    maxMinutes: max && /^\d+$/.test(max) ? Math.max(5, Number(max)) : DEFAULTS.maxMinutes,
    sort: {
      key: validSortKeys.includes(sortKey) ? sortKey : DEFAULTS.sort.key,
      dir: validDirections.includes(dir) ? dir : DEFAULTS.sort.dir,
    },
  };
}

function writeFilters(filters) {
  const params = new URLSearchParams(window.location.search);
  const setOrDelete = (key, value, defaultValue) => {
    if (value === defaultValue || value === '' || value === null || value === undefined) params.delete(key);
    else params.set(key, value);
  };
  setOrDelete('q', filters.q, DEFAULTS.q);
  setOrDelete('period', filters.period, DEFAULTS.period);
  setOrDelete('date', filters.date, DEFAULTS.date);
  setOrDelete('status', filters.status, DEFAULTS.status);
  setOrDelete('priority', filters.priority.join(','), '');
  setOrDelete('max', filters.maxMinutes, DEFAULTS.maxMinutes);
  setOrDelete('sort', filters.sort.key, DEFAULTS.sort.key);
  setOrDelete('dir', filters.sort.dir, DEFAULTS.sort.dir);
  window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params}${window.location.hash}`);
}

export function useTaskFilters() {
  const [filters, setFilters] = React.useState(readFilters);
  const [query, setQuery] = React.useState(() => filters.q);
  const timer = React.useRef(null);

  const setFilter = React.useCallback((key, value) => {
    if (key === 'q') {
      setQuery(value);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setFilters((current) => ({ ...current, q: value }));
      }, 200);
      return;
    }
    setFilters((current) => ({
      ...current,
      [key]: key === 'sort' ? { ...current.sort, ...value } : value,
    }));
  }, []);

  const reset = React.useCallback(() => {
    window.clearTimeout(timer.current);
    setQuery('');
    setFilters({ ...DEFAULTS, date: localDate(), sort: { ...DEFAULTS.sort } });
  }, []);

  React.useEffect(() => {
    writeFilters(filters);
  }, [filters]);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  React.useEffect(() => {
    const onPopState = () => {
      const next = readFilters();
      setFilters(next);
      setQuery(next.q);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const activeCount = [
    filters.priority.length > 0,
    filters.maxMinutes !== null,
    filters.sort.key !== DEFAULTS.sort.key || filters.sort.dir !== DEFAULTS.sort.dir,
  ].filter(Boolean).length;

  return { filters, query, setFilter, reset, activeCount };
}

export { DEFAULTS as TASK_FILTER_DEFAULTS };
