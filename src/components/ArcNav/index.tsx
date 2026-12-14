import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CaretLeft, GridFour, ListBullets } from '@phosphor-icons/react';
import styles from './ArcNav.module.css';
import type { ArcRoute } from './types';
import logoUrl from '../../assets/logo.svg';

const DEFAULT_ROUTES: ArcRoute[] = [
  { id: 'focus', label: 'foco', icon: '◉', path: '/' },
  { id: 'rules', label: 'regras', icon: '✓', path: '/regras' },
  { id: 'notes', label: 'notas', icon: '✎', path: '/notas' },
  { id: 'jobs', label: 'vagas', icon: '▣', path: '/vagas' },
  { id: 'links', label: 'links', icon: '↗', path: '/links' },
  { id: 'games', label: 'gems', icon: '✦', path: '/gems' },
  { id: 'assistant', label: 'ajuda', icon: '?', path: '/ajuda' },
];

const DOT_COLORS = ['#ff6b35', '#f7c948', '#7bdc58', '#55c7e8', '#9d7cff', '#ff75ad'];
const ARC_ANGLES = [196, 224, 248, 272, 296, 320, 344];

function getPoint(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: Math.cos(radians) * radius,
    y: -Math.sin(radians) * radius,
  };
}

export default function ArcNav({
  currentPath = '/',
  routes = DEFAULT_ROUTES,
  navigate,
  onOpenChange,
  backAction,
  backLabel = 'Voltar',
}: {
  currentPath?: string;
  routes?: ArcRoute[];
  navigate: (path: string) => void;
  onOpenChange?: (open: boolean) => void;
  backAction?: () => void;
  backLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [arcOffset, setArcOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const startAngle = useRef(0);
  const dragMoved = useRef(false);

  const activeId = useMemo(
    () => routes.find((route) => route.path === currentPath)?.id || routes[0]?.id,
    [currentPath, routes],
  );

  useEffect(() => {
    onOpenChange?.(open);
  }, [onOpenChange, open]);

  useEffect(() => {
    if (!open) setArcOffset(0);
    setDragging(false);
    dragMoved.current = false;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    startX.current = event.clientX;
    startAngle.current = arcOffset;
    dragMoved.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const next = startAngle.current + (event.clientX - startX.current) * 0.65;
    if (Math.abs(event.clientX - startX.current) > 4) dragMoved.current = true;
    setArcOffset(Math.max(-84, Math.min(84, next)));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    setDragging(false);
    if (dragMoved.current) {
      setArcOffset(Math.round(arcOffset / 28) * 28);
    }
  };

  const handleRoute = (route: ArcRoute) => {
    dragMoved.current = false;
    setOpen(false);
    navigate(route.path);
  };

  const ticks = Array.from({ length: 21 }, (_, index) => {
    const x = -75 + index * 7.5;
    return (
      <line
        key={`tick-${index}`}
        x1={x}
        y1="11"
        x2={x}
        y2="29"
        className={styles.tick}
      />
    );
  });

  return (
    <>
      {open && <button className={styles.backdrop} type="button" aria-label="Fechar navegação" onClick={() => setOpen(false)} />}
      <div className={`${styles.root}${open ? ` ${styles.isOpen}` : ''}`}>
        <div
          className={`${styles.arcViewport}${dragging ? ` ${styles.isDragging}` : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Navegação circular"
        >
          <div className={styles.menuHeader}>
            <p className={styles.menuHint}>toque em um item para navegar</p>
            <button
              type="button"
              className={styles.viewToggle}
              aria-label={viewMode === 'grid' ? 'mudar para lista' : 'mudar para grid'}
              onClick={() => setViewMode((value) => value === 'grid' ? 'list' : 'grid')}
            >
              <span className={`${styles.viewToggleIcon}${viewMode === 'grid' ? ` ${styles.viewToggleIconActive}` : ''}`}>
                <GridFour size={14} aria-hidden="true" />
              </span>
              <span className={`${styles.viewToggleIcon}${viewMode === 'list' ? ` ${styles.viewToggleIconActive}` : ''}`}>
                <ListBullets size={14} aria-hidden="true" />
              </span>
            </button>
          </div>
          <div className={`${styles.arcTrack}${viewMode === 'list' ? ` ${styles.listMode}` : ''}`}>
            <svg className={styles.arcLine} viewBox="-100 0 200 40" aria-hidden="true">
              <path d="M -80 20 H 80" className={styles.dashedArc} />
              {ticks}
            </svg>
            {routes.map((route, index) => {
              const point = getPoint(ARC_ANGLES[index % ARC_ANGLES.length] + arcOffset, 155);
              const isActive = route.id === activeId;
              const distance = Math.abs(index - (routes.length - 1) / 2);
              return (
                <button
                  key={route.id}
                  type="button"
                  className={`${styles.route}${isActive ? ` ${styles.active}` : ''}`}
                  style={{
                    '--x': `${point.x}px`,
                    '--y': `${point.y}px`,
                    '--delay': `${index * 45}ms`,
                    '--distance-opacity': `${Math.max(0.58, 1 - distance * 0.08)}`,
                  } as React.CSSProperties}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={route.label}
                  onClick={() => handleRoute(route)}
                >
                  <span className={styles.routeIcon}><span className={styles.routeGlyph}>{route.id === 'links' ? <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ display: 'block', width: 14, height: 14 }}>
                    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.5 14.5l-2 2.1c-2.7 2.8-6.5-1-3.8-3.8l3.8-4c1.5-1.5 3.2-1.2 4.5.1" />
                      <path d="M14.5 9.5l2-2.1c2.7-2.8 6.5 1 3.8 3.8l-3.8 4c-1.5 1.5-3.2 1.2-4.5-.1" />
                      <path d="M9 15l6-6" />
                    </g>
                  </svg> : route.icon}</span></span>
                  <span className={styles.routeLabel}>{route.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          className={styles.fab}
          aria-expanded={open}
          aria-label={open ? 'Fechar navegação' : 'Abrir navegação'}
          onClick={() => {
            if (!dragMoved.current) setOpen((value) => !value);
            dragMoved.current = false;
          }}
        >
          <span className={`${styles.logoState}${open ? ` ${styles.hiddenState}` : ''}`}>
            <img src={logoUrl} alt="" aria-hidden="true" />
          </span>
          <span className={`${styles.dotsState}${open ? '' : ` ${styles.hiddenState}`}`} aria-hidden="true">
            {DOT_COLORS.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
          </span>
        </button>
        {backAction && (
          <button
            type="button"
            className={styles.backFab}
            aria-label={backLabel}
            title={backLabel}
            onClick={backAction}
          >
            <CaretLeft size={16} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );
}
