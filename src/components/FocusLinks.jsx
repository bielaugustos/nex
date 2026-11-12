import React from 'react';
import { useStored } from '../hooks/useStored';
import { dueReminders, goalLinks, markSeen } from '../models/link.js';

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
  const items = [...reminders, ...references].slice(0, 5);
  if (!items.length) return null;

  return (
    <section className="focus-links" aria-label="Links e referências da atividade">
      <h2>{`referências · ${activeGoal}`}</h2>
      <ul>
        {items.map((link) => (
          <li key={link.id}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setLinks((current) => markSeen(current, link.id))}
            >
              <strong>{link.title}</strong>
              <span>
                {link.domain}
                {reminderIds.has(link.id) && <em>lembrete</em>}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {navigate && <button type="button" onClick={() => navigate('Links')}>ver todos os links</button>}
    </section>
  );
}
