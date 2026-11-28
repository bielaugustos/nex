import React from 'react';
import { ArrowDown, ArrowUp, Minus, Plus } from '@phosphor-icons/react';
import { vibrate } from '../../lib/haptics.js';
import {
  HOUR_PX, MIN_BLOCK_PX, clampZoom, detailLevel, formatClock, freeSlots, hideHourLabel,
  layoutColumns, minutesFromY, snapMinutes, visibleRange, yFromMinutes,
} from '../../lib/diaryTimeline.js';

const TYPE_LABEL = { focus: 'foco', planned: 'planejado', note: 'anotação' };
const MAX_COLUMNS = 3;
const LONG_PRESS_MS = 500;

const hours = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h${String(m).padStart(2, '0')}` : `${m}min`;
};

const blockLabel = (block) => (
  `${TYPE_LABEL[block.type]}${block.activity ? `, ${block.activity}` : ''}, ${block.title}, das ${formatClock(block.ini)} às ${formatClock(block.fim)}`
);

export default function DiaryTimelineGrid({
  blocks, day, isToday, nowMs, onCreate, onUpdatePlan, onRemovePlan, onSelectNote,
}) {
  const [zoom, setZoom] = React.useState(HOUR_PX);
  const [preview, setPreview] = React.useState(null);
  const [selectedId, setSelectedId] = React.useState(null);
  const [openGroup, setOpenGroup] = React.useState(null);
  const [nowOutside, setNowOutside] = React.useState(null);
  const gridRef = React.useRef(null);
  const trackRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const pressRef = React.useRef(null);
  const nowDate = new Date(nowMs);
  const nowMinutes = isToday ? nowDate.getHours() * 60 + nowDate.getMinutes() + nowDate.getSeconds() / 60 : null;

  const shown = React.useMemo(
    () => blocks.map((block) => (preview?.id === block.id
      ? { ...block, ini: preview.ini, fim: preview.ini + preview.dur }
      : block)),
    [blocks, preview],
  );
  const { startHour, endHour } = React.useMemo(() => visibleRange(blocks, nowMinutes == null ? null : Math.floor(nowMinutes)), [blocks, nowMinutes == null]);
  const baseMin = startHour * 60;
  const totalHeight = yFromMinutes((endHour - startHour) * 60, zoom);
  const columns = React.useMemo(() => layoutColumns(shown), [shown]);
  const columnOf = React.useMemo(() => new Map(columns.map((item) => [item.id, item])), [columns]);
  const selected = shown.find((block) => block.id === selectedId) || null;

  const planned = shown.filter((b) => b.type === 'planned').reduce((sum, b) => sum + b.minutes, 0);
  const done = shown.filter((b) => b.type === 'focus').reduce((sum, b) => sum + b.minutes, 0);
  const pct = planned ? Math.min(100, Math.round((done / planned) * 100)) : null;

  const scrollToNow = React.useCallback((smooth = true) => {
    const grid = gridRef.current;
    if (!grid || nowMinutes == null) return;
    const y = yFromMinutes(nowMinutes - baseMin, zoom);
    grid.scrollTo?.({ top: Math.max(0, y - grid.clientHeight * 0.35), behavior: smooth ? 'smooth' : 'auto' });
  }, [nowMinutes == null, baseMin, zoom]);

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const grid = gridRef.current;
      if (!grid) return;
      if (isToday) scrollToNow(false);
      else if (blocks.length) grid.scrollTop = Math.max(0, yFromMinutes(blocks[0].ini - baseMin, zoom) - 40);
      else grid.scrollTop = 0;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [day, isToday, startHour]);

  const updateNowOutside = React.useCallback(() => {
    const grid = gridRef.current;
    if (!grid || nowMinutes == null) { setNowOutside(null); return; }
    const y = yFromMinutes(nowMinutes - baseMin, zoom);
    if (y < grid.scrollTop) setNowOutside('up');
    else if (y > grid.scrollTop + grid.clientHeight) setNowOutside('down');
    else setNowOutside(null);
  }, [nowMinutes, baseMin, zoom]);
  React.useEffect(updateNowOutside, [updateNowOutside]);

  const minuteAt = (clientY) => {
    const bounds = trackRef.current.getBoundingClientRect();
    return baseMin + minutesFromY(clientY - bounds.top, zoom);
  };

  const endDrag = React.useCallback((commit) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (commit && drag.moved && drag.latest) {
      onUpdatePlan?.(drag.planItemId, {
        startTime: formatClock(drag.latest.ini),
        targetMinutes: drag.latest.dur,
      });
    } else if (commit && !drag.moved) {
      setSelectedId(drag.blockId);
    }
    setPreview(null);
  }, [onUpdatePlan]);

  const startDrag = (event, block, mode) => {
    if (block.type !== 'planned' || event.button > 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      blockId: block.id, planItemId: block.planItemId, mode, startY: event.clientY,
      ini: block.ini, dur: block.fim - block.ini, moved: false, latest: null, scroll: gridRef.current?.scrollTop || 0,
    };
  };

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const grid = gridRef.current;
    const delta = event.clientY - drag.startY + ((grid?.scrollTop || 0) - drag.scroll);
    if (!drag.moved && Math.abs(delta) < 4) return;
    drag.moved = true;
    const diff = snapMinutes(minutesFromY(delta, zoom));
    let ini = drag.ini;
    let dur = drag.dur;
    if (drag.mode === 'move') ini = Math.max(0, Math.min(1440 - dur, drag.ini + diff));
    else dur = Math.max(5, Math.min(1440 - ini, drag.dur + diff));
    drag.latest = { ini, dur };
    setPreview({ id: drag.blockId, ini, dur });
    if (grid) {
      const bounds = grid.getBoundingClientRect();
      if (event.clientY < bounds.top + 40) grid.scrollTop -= 12;
      else if (event.clientY > bounds.bottom - 40) grid.scrollTop += 12;
    }
  };

  const cancelPress = () => {
    window.clearTimeout(pressRef.current?.timer);
    pressRef.current = null;
  };
  React.useEffect(() => cancelPress, []);

  const onTrackPointerDown = (event) => {
    if (event.target !== event.currentTarget && !event.target.classList.contains('diary-tl-line')) return;
    const minute = snapMinutes(minuteAt(event.clientY), 5);
    pressRef.current = {
      x: event.clientX, y: event.clientY,
      timer: window.setTimeout(() => {
        pressRef.current = null;
        vibrate(10);
        onCreate?.(Math.max(0, Math.min(1435, minute)));
      }, LONG_PRESS_MS),
    };
  };
  const onTrackPointerMove = (event) => {
    const press = pressRef.current;
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) cancelPress();
  };

  const onWheel = (event) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    setZoom((value) => clampZoom(value - event.deltaY * 0.5));
  };

  const pinchRef = React.useRef(null);
  const onTouchMove = (event) => {
    if (event.touches.length !== 2) { pinchRef.current = null; return; }
    const [a, b] = event.touches;
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (pinchRef.current) setZoom((value) => clampZoom(value * (distance / pinchRef.current)));
    pinchRef.current = distance;
  };

  const hourMarks = [];
  for (let h = startHour; h <= endHour; h += 1) hourMarks.push(h * 60);
  const fine = zoom >= 110;
  const slots = freeSlots(shown, isToday ? Math.max(baseMin, Math.ceil(nowMinutes / 5) * 5) : baseMin, endHour * 60, 45);

  const hidden = (blockList) => blockList.filter((b) => (columnOf.get(b.id)?.col ?? 0) >= 2 && (columnOf.get(b.id)?.total ?? 1) > MAX_COLUMNS);
  const hiddenBlocks = hidden(shown);

  return (
    <div className="diary-tl">
      <div className="diary-tl-toolbar">
        <span className="diary-tl-summary">
          planejado {hours(planned)} · realizado {hours(done)}{pct != null ? ` · ${pct}%` : ''}
        </span>
        <span className="diary-tl-zoom">
          <button type="button" aria-label="Diminuir zoom" onClick={() => setZoom((v) => clampZoom(v - 16))}><Minus size={14} aria-hidden="true" /></button>
          <button type="button" aria-label="Aumentar zoom" onClick={() => setZoom((v) => clampZoom(v + 16))}><Plus size={14} aria-hidden="true" /></button>
        </span>
      </div>
      <div className="diary-tl-frame">
        <div
          ref={gridRef}
          className="diary-tl-grid"
          onScroll={updateNowOutside}
          onWheel={onWheel}
          onTouchMove={onTouchMove}
          onTouchEnd={() => { pinchRef.current = null; }}
        >
          <div className="diary-tl-body" style={{ height: totalHeight }}>
            <div className="diary-tl-hours" aria-hidden="true">
              {hourMarks.map((minute) => (
                !hideHourLabel(minute, nowMinutes, zoom) && (
                  <span key={minute} style={{ transform: `translateY(${yFromMinutes(minute - baseMin, zoom)}px)` }}>{formatClock(minute)}</span>
                )
              ))}
            </div>
            <div
              ref={trackRef}
              className="diary-tl-track"
              onPointerDown={onTrackPointerDown}
              onPointerMove={onTrackPointerMove}
              onPointerUp={cancelPress}
              onPointerCancel={cancelPress}
            >
              {hourMarks.map((minute) => (
                <React.Fragment key={minute}>
                  <i className="diary-tl-line" style={{ transform: `translateY(${yFromMinutes(minute - baseMin, zoom)}px)` }} aria-hidden="true" />
                  {fine && minute < endHour * 60 && [15, 30, 45].map((extra) => (
                    <i key={extra} className="diary-tl-line is-fine" style={{ transform: `translateY(${yFromMinutes(minute + extra - baseMin, zoom)}px)` }} aria-hidden="true" />
                  ))}
                </React.Fragment>
              ))}
              {slots.map((slot) => (
                <button
                  key={`free-${slot.ini}`}
                  type="button"
                  className="diary-tl-free"
                  style={{ transform: `translateY(${yFromMinutes(slot.ini - baseMin, zoom) + 4}px)` }}
                  onClick={() => onCreate?.(slot.ini)}
                  aria-label={`Livre ${hours(slot.fim - slot.ini)} a partir das ${formatClock(slot.ini)}. Criar bloco`}
                >
                  livre {hours(slot.fim - slot.ini)} · + foco
                </button>
              ))}
              {shown.map((block) => {
                const info = columnOf.get(block.id) || { col: 0, total: 1 };
                if (info.total > MAX_COLUMNS && info.col >= 2) return null;
                const total = Math.min(info.total, MAX_COLUMNS);
                const height = Math.max(yFromMinutes(block.fim - block.ini, zoom), MIN_BLOCK_PX);
                const level = detailLevel(height);
                const dragging = preview?.id === block.id;
                return (
                  <div
                    key={block.id}
                    role="button"
                    tabIndex={0}
                    aria-label={blockLabel(block)}
                    className={`diary-tl-block is-${block.type}${block.ghost ? ' is-ghost' : ''}${dragging ? ' is-dragging' : ''}${selectedId === block.id ? ' is-selected' : ''}`}
                    style={{
                      transform: `translateY(${yFromMinutes(block.ini - baseMin, zoom)}px)`,
                      height,
                      left: `calc(8px + (100% - 16px) * ${info.col / total})`,
                      width: `calc((100% - 16px) / ${total} - 4px)`,
                    }}
                    onPointerDown={(event) => startDrag(event, block, 'move')}
                    onPointerMove={moveDrag}
                    onPointerUp={() => endDrag(true)}
                    onPointerCancel={() => endDrag(false)}
                    onClick={() => { if (block.type !== 'planned') setSelectedId(block.id); }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedId(block.id);
                      }
                    }}
                  >
                    <strong>{block.title}</strong>
                    {level !== 'title' && <span>{formatClock(block.ini)}–{formatClock(block.fim)}{block.minutes ? ` · ${block.minutes}m` : ''}</span>}
                    {(level === 'activity' || level === 'full') && block.activity && <span>{block.activity}</span>}
                    {level === 'full' && block.note && <p>{block.note}</p>}
                    {block.type === 'focus' && block.planItemId && level !== 'title' && <em>✓ cumpriu {block.minutes} min</em>}
                    {block.type === 'planned' && (
                      <b
                        className="diary-tl-resize"
                        role="presentation"
                        onPointerDown={(event) => startDrag(event, block, 'resize')}
                        onPointerMove={moveDrag}
                        onPointerUp={() => endDrag(true)}
                        onPointerCancel={() => endDrag(false)}
                      />
                    )}
                    {dragging && <u className="diary-tl-chip">{formatClock(preview.ini)}</u>}
                  </div>
                );
              })}
              {hiddenBlocks.length > 0 && (
                <button
                  type="button"
                  className="diary-tl-more"
                  style={{ transform: `translateY(${yFromMinutes(Math.min(...hiddenBlocks.map((b) => b.ini)) - baseMin, zoom)}px)` }}
                  aria-label={`Mais ${hiddenBlocks.length} blocos`}
                  onClick={() => setOpenGroup((value) => (value ? null : hiddenBlocks.map((b) => b.id)))}
                >
                  +{hiddenBlocks.length}
                </button>
              )}
            </div>
            {nowMinutes != null && nowMinutes >= baseMin && nowMinutes <= endHour * 60 && (
              <span
                className="diary-tl-now"
                style={{ transform: `translateY(${yFromMinutes(nowMinutes - baseMin, zoom)}px)` }}
                role="img"
                aria-label={`Agora, ${formatClock(nowMinutes)}`}
              >
                <b>{formatClock(nowMinutes)}</b>
              </span>
            )}
          </div>
        </div>
        {nowOutside && (
          <button type="button" className="diary-tl-jump" onClick={() => scrollToNow(true)}>
            {nowOutside === 'down' ? <ArrowDown size={14} aria-hidden="true" /> : <ArrowUp size={14} aria-hidden="true" />} agora
          </button>
        )}
        <button
          type="button"
          className="diary-tl-add"
          aria-label="Novo bloco planejado"
          onClick={() => onCreate?.(isToday ? Math.ceil(nowMinutes / 5) * 5 : 9 * 60)}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      {openGroup && (
        <ul className="diary-tl-group" aria-label="Blocos sobrepostos">
          {shown.filter((b) => openGroup.includes(b.id)).map((block) => (
            <li key={block.id}>
              <button type="button" onClick={() => { setSelectedId(block.id); setOpenGroup(null); }}>
                {formatClock(block.ini)} · {block.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <aside className={`diary-tl-sheet is-${selected.type}`} aria-label="Detalhe do bloco">
          <header>
            <span>{TYPE_LABEL[selected.type]}{selected.activity ? ` · ${selected.activity}` : ''}</span>
            <button type="button" aria-label="Fechar detalhe" onClick={() => setSelectedId(null)}>×</button>
          </header>
          {selected.type === 'planned' ? (
            <input
              className="diary-tl-title"
              aria-label="Título do bloco"
              value={selected.title}
              onChange={(event) => onUpdatePlan?.(selected.planItemId, { title: event.target.value })}
            />
          ) : <strong>{selected.title}</strong>}
          <p>{formatClock(selected.ini)} – {formatClock(selected.fim)}{selected.minutes ? ` · ${selected.minutes} min` : ''}</p>
          {selected.note && <p>{selected.note}</p>}
          {selected.type === 'planned' && (
            <div className="diary-tl-steppers">
              <span>
                início
                <button type="button" aria-label="Início 5 minutos antes" onClick={() => onUpdatePlan?.(selected.planItemId, { startTime: formatClock(Math.max(0, selected.ini - 5)) })}>−5</button>
                <button type="button" aria-label="Início 5 minutos depois" onClick={() => onUpdatePlan?.(selected.planItemId, { startTime: formatClock(Math.min(1435, selected.ini + 5)) })}>+5</button>
              </span>
              <span>
                duração
                <button type="button" aria-label="Duração menos 5 minutos" onClick={() => onUpdatePlan?.(selected.planItemId, { targetMinutes: Math.max(5, selected.minutes - 5) })}>−5</button>
                <button type="button" aria-label="Duração mais 5 minutos" onClick={() => onUpdatePlan?.(selected.planItemId, { targetMinutes: Math.min(480, selected.minutes + 5) })}>+5</button>
              </span>
              <button type="button" className="diary-tl-remove" onClick={() => { onRemovePlan?.(selected.planItemId); setSelectedId(null); }}>tirar da linha do tempo</button>
            </div>
          )}
          {selected.type === 'note' && (
            <button type="button" className="diary-tl-open" onClick={() => onSelectNote?.(selected.entryId)}>abrir anotação</button>
          )}
        </aside>
      )}
    </div>
  );
}
