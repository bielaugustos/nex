import React from 'react';
import ExpandableTextarea from './ExpandableTextarea.jsx';
import PeekRating from './PeekRating';

export default function FinishSessionDialog({
  elapsed,
  goal,
  goalColor,
  mode,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  rating,
  onRatingChange,
  onSave,
  onDiscard,
  requireRating = false,
  showModeLabel = true,
  showTitle = true,
  bookLinked = false,
}) {
  const seconds = Math.max(0, Math.round(Number(elapsed) || 0));
  const [showNotes, setShowNotes] = React.useState(Boolean(notes));
  const [chapterChoices, setChapterChoices] = React.useState(['capítulo 1', 'capítulo 2', 'capítulo 3']);
  const [pageChoices, setPageChoices] = React.useState(['1–10', '11–20', '21–30', '31–40']);
  const normalizedTitle = String(title || '').toLocaleLowerCase('pt-BR');
  const normalizedGoal = String(goal || 'Sem objetivo').toLocaleLowerCase('pt-BR');
  const normalizedMode = String(mode || 'foco profundo').toLocaleLowerCase('pt-BR');
  const applyDetailChip = (value, type) => {
    const current = String(title || '').trim();
    const chapter = current.match(/capítulo\s+\d+/i)?.[0] || '';
    const pages = current.match(/páginas\s+\d+(?:\s*[–-]\s*\d+)?/i)?.[0] || '';
    const base = current
      .replace(/capítulo\s+\d+/i, '')
      .replace(/páginas\s+\d+(?:\s*[–-]\s*\d+)?/i, '')
      .replace(/\s*·\s*/g, ' ')
      .trim();
    const nextChapter = type === 'chapter' ? value : chapter;
    const nextPages = type === 'pages' ? value : pages;
    onTitleChange([base, nextChapter, nextPages].filter(Boolean).join(' · '));
  };

  return (
    <>
      <h2>registrar sessão</h2>
      <p className="finish-session-summary">
        <span>{Math.floor(seconds / 60)}m {String(seconds % 60).padStart(2, '0')}s realizados</span>
        <span aria-hidden="true">·</span>
        <strong style={{ '--session-goal-color': goalColor }}>{normalizedGoal}</strong>
        <span aria-hidden="true">·</span>
        <span>{showModeLabel ? `modo ${normalizedMode}` : normalizedMode}</span>
      </p>
      {showTitle && (
        <>
          <label>
            {bookLinked ? 'título do trecho' : 'nome'}
            <input
              className="nexo-welcome-neobrutalist-input"
              value={normalizedTitle}
              onChange={(e) => onTitleChange(e.target.value.toLocaleLowerCase('pt-BR'))}
              placeholder={bookLinked ? 'capítulo 1 · páginas 10–18' : 'o que você focou hoje?'}
            />
          </label>
          {bookLinked && (
            <div className="finish-session-page-chips">
              <div className="finish-session-page-chip-group" aria-label="Sugestões de capítulos">
                <span className="finish-session-page-chip-label">capítulos</span>
                {chapterChoices.map((chapter) => (
                  <button
                    key={chapter}
                    type="button"
                    className={`finish-session-page-chip${String(title || '').toLocaleLowerCase('pt-BR').includes(chapter.toLocaleLowerCase('pt-BR')) ? ' is-selected' : ''}`}
                    onClick={() => applyDetailChip(chapter, 'chapter')}
                  >
                    {chapter}
                  </button>
                ))}
                <button
                  type="button"
                  className="finish-session-page-chip finish-session-page-chip-more"
                  onClick={() => setChapterChoices((choices) => [...choices, `capítulo ${choices.length + 1}`])}
                >
                  + capítulo
                </button>
              </div>
              <div className="finish-session-page-chip-group" aria-label="Sugestões de páginas">
                <span className="finish-session-page-chip-label">páginas</span>
                {pageChoices.map((pageRange) => (
                  <button
                    key={pageRange}
                    type="button"
                    className={`finish-session-page-chip${String(title || '').toLocaleLowerCase('pt-BR').includes(`páginas ${pageRange}`.toLocaleLowerCase('pt-BR')) ? ' is-selected' : ''}`}
                    onClick={() => applyDetailChip(`páginas ${pageRange}`, 'pages')}
                  >
                    {pageRange}
                  </button>
                ))}
                <button
                  type="button"
                  className="finish-session-page-chip finish-session-page-chip-more"
                  onClick={() => setPageChoices((choices) => {
                    const start = choices.length * 10 + 1;
                    return [...choices, `${start}–${start + 9}`];
                  })}
                >
                  + páginas
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <button
        type="button"
        className="finish-session-notes-toggle"
        aria-expanded={showNotes}
        onClick={() => setShowNotes((visible) => !visible)}
      >
        {showNotes ? 'ocultar reflexão ou referência (opcional)' : 'adicionar reflexão ou referência (opcional)'}
      </button>
      {showNotes && (
        <ExpandableTextarea
          className="nexo-welcome-neobrutalist-input finish-session-notes-input"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder={bookLinked ? 'o que você entendeu ou qual trecho quer guardar?' : 'quer deixar alguma reflexão ou anotação?'}
          aria-label="Reflexão opcional"
        />
      )}
      <fieldset className="rating" aria-label="Avaliação da sessão">
        <PeekRating
          value={rating ?? 0}
          count={5}
          shape="star"
          labels={['1 estrela', '2 estrelas', '3 estrelas', '4 estrelas', '5 estrelas']}
          activeColor="#f5b400"
          idleColor="#52525b"
          tipColor="#27272a"
          tipTextColor="#f5f5f5"
          size={32}
          lift={7}
          magnify={1.15}
          riseDuration={320}
          popScale={1.3}
          showTip
          allowClear
          ariaLabel="Avaliação da sessão"
          onChange={(value) => onRatingChange(value === 0 ? null : value)}
          showLabels={false}
        />
      </fieldset>
      <div className="session-actions">
        <button
          className="secondary focus-settings-save finish-session-save"
          onClick={() => {
            if (window.confirm('Deseja descartar esta sessão?')) onDiscard();
          }}
        >
          descartar sessão
        </button>
        <button
          className="primary start focus-settings-save finish-session-save"
          onClick={onSave}
          disabled={requireRating && rating == null}
        >
          salvar em notas
        </button>
      </div>
    </>
  );
}
