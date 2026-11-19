import React from 'react';
import { Check } from '@phosphor-icons/react';
import { useStored } from '../hooks/useStored';
import { dueReminders, goalLinks, markSeen } from '../models/link.js';
import '../styles/links.css';

export default function FocusLinks({ activeGoal, navigate }) {
  const [links, setLinks] = useStored('links', []);
  const [collections] = useStored('link-collections', []);
  const safeLinks = Array.isArray(links) ? links.filter((item) => item && item.url) : [];
  const safeCollections = Array.isArray(collections) ? collections : [];

  const reminders = dueReminders(safeLinks, safeCollections, activeGoal);
  const reminderIds = new Set(reminders.map((item) => item.id));
  const references = goalLinks(safeLinks, safeCollections, activeGoal)
    .filter((item) => !reminderIds.has(item.id))
    .sort((a, b) => Number(a.seen) - Number(b.seen))
    .slice(0, 3);
  const seenUrls = new Set();
  const items = [...reminders, ...references]
    .filter((item) => {
      const url = String(item.url).trim().toLocaleLowerCase();
      if (seenUrls.has(url)) return false;
      seenUrls.add(url);
      return true;
    })
    .slice(0, 5);
  if (!items.length) return null;

  return (
    <section className="focus-links" aria-label="Links e referências da atividade">
      <div className="focus-links-header">
        <h2>{`referências · ${activeGoal}`}</h2>
        <button
          type="button"
          className="focus-links-confirm"
          aria-label="Confirmar referências"
          title="Confirmar referências"
          onClick={() => setLinks((current) => items.reduce((list, item) => markSeen(list, item.id), current))}
        >
          <Check size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <ul>
        {items.map((link) => {
          const hasDistinctDomain = link.domain
            && String(link.domain).trim().toLocaleLowerCase() !== String(link.title).trim().toLocaleLowerCase();
          const isReminder = reminderIds.has(link.id);
          const tags = Array.isArray(link.tags) ? link.tags.filter(Boolean) : [];
          return (
            <li key={link.id}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setLinks((current) => markSeen(current, link.id))}
              >
                {tags.length > 0 && (
                  <span className="focus-links-tags">{tags.map((tag) => `#${tag}`).join(' ')}</span>
                )}
                <strong>{link.title}</strong>
                {(hasDistinctDomain || isReminder) && (
                  <span>
                    {hasDistinctDomain && link.domain}
                    {isReminder && <em className={hasDistinctDomain ? '' : 'is-first'}>lembrete</em>}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
      {navigate && <button type="button" className="links-no-reminder-button" onClick={() => navigate('Links')}>ver todos os links</button>}
    </section>
  );
}
