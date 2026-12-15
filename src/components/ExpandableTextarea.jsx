import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowsOutSimple, ArrowsInSimple } from '@phosphor-icons/react';
import './ExpandableTextarea.css';

export default function ExpandableTextarea({ value, id, ...props }) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const limit = expanded ? Math.max(300, Math.round(window.innerHeight * .65)) : 240;
    const minimum = expanded ? 300 : 116;
    const height = Math.min(limit, Math.max(minimum, el.scrollHeight + el.offsetHeight - el.clientHeight));
    el.style.height = height + 'px';
    el.style.overflowY = el.scrollHeight > el.clientHeight ? 'auto' : 'hidden';
  }, [value, expanded]);
  return <div className="nexo-expandable-textarea">
    <textarea {...props} id={fieldId} ref={ref} value={value} />
    <button type="button" className="nexo-expandable-textarea-toggle" aria-expanded={expanded} aria-controls={fieldId} onClick={() => setExpanded(v => !v)}>
      {expanded ? <ArrowsInSimple size={15} aria-hidden="true" /> : <ArrowsOutSimple size={15} aria-hidden="true" />}
      {expanded ? 'recolher campo' : 'expandir campo'}
    </button>
  </div>;
}
