import { useId, type ButtonHTMLAttributes, type CSSProperties } from 'react';
import './NexoGlossIcon.css';

export type GlossTone =
  | 'graphite' | 'lime' | 'rose' | 'aqua'
  | 'tangerine' | 'fuchsia' | 'coral' | 'violet';
export type GlossFinish = 'candy' | 'satin' | 'glass' | 'flat';
export type GlossGlyph =
  | 'camera' | 'chat' | 'sparkle' | 'weather' | 'video' | 'book' | 'flower'
  | 'focus' | 'habits' | 'notes' | 'jobs' | 'calendar' | 'search' | 'add';

export type NexoGlossIconProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'> & {
  icon: GlossGlyph;
  label: string;
  tone?: GlossTone;
  finish?: GlossFinish;
  size?: number;
  showLabel?: boolean;
  /** Use for toggle buttons. For navigation, pass aria-current yourself instead. */
  selected?: boolean;
};

function GlossArtwork({ icon }: { icon: GlossGlyph }) {
  const uid = useId().replace(/:/g, '');
  const paper = `url(#${uid}-paper)`;
  const pink = `url(#${uid}-pink)`;
  const white = `url(#${uid}-white)`;
  const sun = `url(#${uid}-sun)`;
  const ink = `url(#${uid}-ink)`;
  const common = { strokeLinejoin: 'round' as const };

  return (
    <svg className="nexo-gloss__symbol" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${uid}-paper`} x1="0" x2=".1" y1="0" y2="1"><stop stopColor="#fffdf1"/><stop offset=".55" stopColor="#fff0c7"/><stop offset="1" stopColor="#f8bc77"/></linearGradient>
        <linearGradient id={`${uid}-white`} x1=".15" y1="0" x2=".85" y2="1"><stop stopColor="#ffffff"/><stop offset=".52" stopColor="#f4fff9"/><stop offset="1" stopColor="#b9cbd0"/></linearGradient>
        <linearGradient id={`${uid}-pink`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fff9ff"/><stop offset=".5" stopColor="#ffe8f7"/><stop offset="1" stopColor="#ef7ec8"/></linearGradient>
        <linearGradient id={`${uid}-sun`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fff2ab"/><stop offset=".52" stopColor="#ffd542"/><stop offset="1" stopColor="#f6a700"/></linearGradient>
        <linearGradient id={`${uid}-ink`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#876c46"/><stop offset="1" stopColor="#423b39"/></linearGradient>
      </defs>
      {icon === 'camera' && <>
        <rect x="10" y="26" width="80" height="50" rx="16" fill={white} stroke="#fff" strokeWidth="1.6"/>
        <path d="M18 32 Q26 28 38 29 H76" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.6"/>
        <circle cx="50" cy="51" r="17" fill="#777d7e"/>
        <circle cx="50" cy="51" r="10" fill="#d1d4d4"/>
        <circle cx="77" cy="36" r="6" fill="#898c8b"/>
      </>}
      {icon === 'chat' && <>
        <path d="M16 46 C16 24 35 16 52 16 C73 16 86 31 85 50 C84 70 67 80 47 78 L27 86 L29 73 C20 67 16 57 16 46Z" fill={white} stroke="#fcfff4" strokeWidth="1.8" {...common}/>
        <ellipse cx="38" cy="44" rx="4.6" ry="5.6" fill="#527a13"/>
        <ellipse cx="62" cy="44" rx="4.6" ry="5.6" fill="#527a13"/>
        <path d="M31 59 Q50 80 69 58" stroke="#527a13" strokeWidth="6.5" strokeLinecap="round" fill="none"/>
      </>}
      {icon === 'sparkle' && <>
        <path d="M50 10 C53 27 58 39 68 43 L89 50 L68 57 C58 61 53 73 50 90 C47 73 42 61 32 57 L11 50 L32 43 C42 39 47 27 50 10Z" fill={pink} stroke="#fff3ff" strokeWidth="2"/>
        <path d="M50 14 L50 86 M14 50 L86 50" fill="none" stroke="#fff" strokeWidth="1.4" strokeOpacity=".8"/>
        <path d="M33 33 L67 67 M67 33 L33 67" fill="none" stroke="#fff5ff" strokeWidth="1.5" strokeOpacity=".72"/>
      </>}
      {icon === 'weather' && <>
        <circle cx="66" cy="34" r="19" fill={sun} stroke="#fff5bd" strokeWidth="1.3"/>
        <path d="M24 75 C8 74 6 59 15 50 C21 43 27 44 33 46 C37 31 51 27 62 34 C69 38 72 46 73 51 C85 50 92 59 89 69 C87 78 80 80 69 80 H30 C27 80 25 78 24 75Z" fill={white} stroke="#d7f7ff" strokeWidth="1.2"/>
      </>}
      {icon === 'video' && <>
        <rect x="11" y="24" width="55" height="55" rx="15" fill={white} stroke="#e9fff0" strokeWidth="1.8"/>
        <path d="M70 40 L91 27 Q96 25 96 33 L96 73 Q96 80 91 76 L70 62 Z" fill={white} stroke="#e9fff0" strokeWidth="1.6"/>
        <circle cx="17" cy="39" r="3.3" fill="#fff" opacity=".85"/>
      </>}
      {icon === 'book' && <>
        <rect x="16" y="17" width="69" height="70" rx="8" fill="#d18c35" opacity=".6"/>
        <rect x="12" y="13" width="70" height="70" rx="8" fill={paper} stroke="#fff6dd" strokeWidth="1.6"/>
        <text x="47" y="39" fontSize="20" fontWeight="1000" fontFamily="Arial Black, system-ui, sans-serif" textAnchor="middle" fill="#9b570d" letterSpacing="-1">BOOK</text>
        <rect x="19" y="62" width="31" height="5" rx=".7" fill="#cb8937"/>
        <rect x="19" y="71" width="39" height="5" rx=".7" fill="#cb8937"/>
      </>}
      {icon === 'flower' && <>
        {[0,60,120,180,240,300].map((angle) => (
          <ellipse key={angle} cx="50" cy="28" rx="10.4" ry="24" transform={`rotate(${angle} 50 50)`} fill={pink} stroke="#fff3ff" strokeWidth=".6"/>
        ))}
        <circle cx="50" cy="50" r="8.2" fill="#e80097" stroke="#ffcae9" strokeWidth="1.4"/>
        <circle cx="47" cy="47" r="3" fill="#fff" opacity=".48"/>
      </>}
      {icon === 'focus' && <>
        <circle cx="50" cy="52" r="33" fill={white} stroke="#fff" strokeWidth="2"/>
        <circle cx="50" cy="52" r="24" fill="none" stroke="#f26952" strokeWidth="6" strokeDasharray="119 35" strokeLinecap="round" transform="rotate(-90 50 52)"/>
        <path d="M46 41 L63 52 L46 63 Z" fill="#ef6954"/>
      </>}
      {icon === 'habits' && <>
        <rect x="18" y="16" width="64" height="70" rx="15" fill={white} stroke="#fff" strokeWidth="2"/>
        <path d="M30 39 L39 48 L55 30" fill="none" stroke="#5e9f27" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M30 66 L39 74 L55 57" fill="none" stroke="#5e9f27" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M62 37 H72 M62 65 H72" stroke="#94b478" strokeWidth="4" strokeLinecap="round"/>
      </>}
      {icon === 'notes' && <>
        <path d="M24 13 H68 L82 29 V82 Q82 88 75 88 H24 Q18 88 18 82 V20 Q18 13 24 13Z" fill={paper} stroke="#fff6df" strokeWidth="2"/>
        <path d="M68 13 V28 H82" fill="#ffe3b5" stroke="#e4b884" strokeWidth="1.5"/>
        <path d="M31 44 H67 M31 55 H63 M31 66 H54" stroke="#c79564" strokeWidth="5" strokeLinecap="round"/>
        <path d="M69 59 L83 73 L62 88 L54 89 L56 81Z" fill="#b583ff" stroke="#fff" strokeWidth="1.2"/>
      </>}
      {icon === 'jobs' && <>
        <rect x="14" y="35" width="72" height="47" rx="10" fill={white} stroke="#fff" strokeWidth="2"/>
        <path d="M34 35 V27 Q34 21 40 21 H60 Q66 21 66 27 V35" fill="none" stroke="#fcfff9" strokeWidth="7"/>
        <path d="M15 46 Q50 68 85 46" fill="none" stroke="#b3c0c0" strokeWidth="2.8"/>
        <rect x="43" y="54" width="14" height="12" rx="3" fill="#8f9b9b"/>
      </>}
      {icon === 'calendar' && <>
        <rect x="14" y="19" width="72" height="68" rx="11" fill={white} stroke="#fff" strokeWidth="2"/>
        <path d="M14 37 H86" stroke="#efac9b" strokeWidth="11"/>
        <path d="M33 15 V27 M67 15 V27" stroke="#be5c53" strokeWidth="7" strokeLinecap="round"/>
        {[0,1,2,3].map((i) => <rect key={i} x={28+(i%2)*28} y={50+Math.floor(i/2)*18} width="17" height="9" rx="3" fill="#b4c1c1"/>)}
      </>}
      {icon === 'search' && <>
        <circle cx="45" cy="42" r="23" stroke="#fff" strokeWidth="12" fill="none"/>
        <circle cx="45" cy="42" r="21" stroke="#c1d5e2" strokeWidth="3" fill="none"/>
        <path d="M63 61 L84 83" stroke="#eaf8fc" strokeWidth="13" strokeLinecap="round"/>
      </>}
      {icon === 'add' && <>
        <circle cx="50" cy="50" r="34" fill={white} stroke="#fff" strokeWidth="2"/>
        <path d="M50 32 V68 M32 50 H68" fill="none" stroke="#fa765b" strokeWidth="9" strokeLinecap="round"/>
      </>}
    </svg>
  );
}

export function NexoGlossIcon({
  icon,
  label,
  tone = 'coral',
  finish = 'candy',
  size = 88,
  showLabel = false,
  selected,
  className = '',
  style,
  type = 'button',
  ...buttonProps
}: NexoGlossIconProps) {
  // Avoid broken layouts from accidentally passing invalid dimensions.
  const safeSize = Math.max(44, Math.min(256, Number.isFinite(size) ? size : 88));
  return (
    <button
      {...buttonProps}
      type={type}
      className={`nexo-gloss ${className}`.trim()}
      data-tone={tone}
      data-finish={finish}
      data-selected={selected ? 'true' : undefined}
      aria-label={label}
      aria-pressed={selected === undefined ? undefined : selected}
      style={{ '--ng-size': `${safeSize}px`, ...style } as CSSProperties}
    >
      <span className="nexo-gloss__orb"><GlossArtwork icon={icon}/></span>
      {showLabel && <span className="nexo-gloss__label" aria-hidden="true">{label}</span>}
    </button>
  );
}
