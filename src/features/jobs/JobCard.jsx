import React from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react';

export default function JobCard({ job, onApply, onDetails }) {
  return (
    <div className="job">
      <div className="job-top">
        <div className="job-color" aria-hidden="true" />
        <div>
          <b>{job.title}</b>
          <p>{job.company} • {job.salary} • {job.type} • {job.location}</p>
        </div>
      </div>
      <div className="job-actions">
        <button className="apply" onClick={onApply}>
          Candidatar-se <ArrowSquareOut size={16} />
        </button>
        <button
          className="details"
          onClick={onDetails}
        >
          ver detalhes
        </button>
      </div>
    </div>
  );
}
