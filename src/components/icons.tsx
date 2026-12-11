import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color: string };

export const GridIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    {[0, 1, 2].flatMap(r => [0, 1, 2].map(c => (
      <Rect key={`${r}${c}`} x={3 + c * 6.5} y={3 + r * 6.5} width={5} height={5} rx={1} opacity={r * 3 + c > 4 ? 0.35 : 1} />
    )))}
  </Svg>
);
export const ListIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round">
    <Circle cx={5} cy={7} r={1.8} fill={color} stroke="none" /><Circle cx={5} cy={12} r={1.8} fill={color} stroke="none" /><Circle cx={5} cy={17} r={1.8} fill={color} stroke="none" />
    <Path d="M10 7h10M10 12h10M10 17h7" />
  </Svg>
);
export const SlidersIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><Circle cx={16} cy={7} r={2.2} /><Circle cx={8} cy={17} r={2.2} />
  </Svg>
);
export const PlusIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg>
);
export const CheckIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
);
export const PauseIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Rect x={6.5} y={5} width={3.6} height={14} rx={1.2} /><Rect x={13.9} y={5} width={3.6} height={14} rx={1.2} /></Svg>
);
export const PlayIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Path d="M8 5.5v13l10.5-6.5z" /></Svg>
);
export const CloseIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round"><Path d="M6 6l12 12M18 6L6 18" /></Svg>
);
export const UndoIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><Path d="M9 7L4.5 11.5 9 16" /><Path d="M5 11.5h9a5 5 0 010 10h-2" /></Svg>
);
export const QuoteIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Path d="M4 11.5C4 7.9 6 5.6 9.3 5l.6 1.6C8 7.2 7.1 8.4 7 10h3v8H4zm10 0c0-3.6 2-5.9 5.3-6.5l.6 1.6c-1.9.6-2.8 1.8-2.9 3.4h3v8h-6z" /></Svg>
);
export const ChevronIcon = ({ size = 22, color, left }: P & { left?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></Svg>
);
export const HeartIcon = ({ size = 22, color, filled }: P & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color} strokeWidth={1.9} strokeLinejoin="round"><Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z" /></Svg>
);
export const BookIcon = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5v13c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" /><Path d="M12 6v13" /></Svg>
);
export const ArrowOutIcon = ({ size = 18, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round"><Path d="M7 17L17 7M9 7h8v8" /></Svg>
);
export const CalendarIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3.5} y={5} width={17} height={15.5} rx={3} /><Path d="M3.5 10h17M8 3v4M16 3v4" />
    <Rect x={7} y={13} width={3} height={3} rx={0.6} fill={color} stroke="none" /><Rect x={14} y={13} width={3} height={3} rx={0.6} fill={color} stroke="none" opacity={0.4} />
  </Svg>
);
export const RotateIcon = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3} y={10} width={18} height={10.5} rx={2} /><Path d="M7.5 6.5a7 7 0 0 1 9 0M16.5 3.5v3h-3" />
  </Svg>
);
export const HourglassIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 6 4.5 8.5S7.5 16 7.5 20.5M16.5 3.5c0 4.5-4.5 6-4.5 8.5s4.5 4 4.5 8.5" />
    <Path d="M10 18.5h4" />
  </Svg>
);
export const ClockIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3.5} y={3.5} width={17} height={17} rx={3} /><Path d="M12 7.5V12l3 2" />
  </Svg>
);
export const RepeatIcon = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3" />
  </Svg>
);
// Row and benefit icons (Settings, feature intros): same 24-grid outline style as the rest.
const Line = ({ size = 24, color, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">{children}</Svg>
);
export const PersonIcon = (p: P) => <Line {...p}><Circle cx={12} cy={8} r={3.5} /><Path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></Line>;
export const PeopleIcon = (p: P) => <Line {...p}><Circle cx={9} cy={8.5} r={3} /><Path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6" /><Path d="M15.5 5.8a3 3 0 010 5.4M17.5 14.6c1.6.6 2.7 2 3 4.4" /></Line>;
export const CloudIcon = (p: P) => <Line {...p}><Path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.2 4.7 4.7 0 007 18.5z" /></Line>;
export const LockIcon = (p: P) => <Line {...p}><Rect x={5} y={10.5} width={14} height={10} rx={2.5} /><Path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3" /></Line>;
export const BellIcon = (p: P) => <Line {...p}><Path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15z" /><Path d="M10 20.5a2 2 0 004 0" /></Line>;
export const ContrastIcon = (p: P) => <Line {...p}><Circle cx={12} cy={12} r={8} /><Path d="M12 4v16" /><Path d="M12 4a8 8 0 010 16z" fill={p.color} /></Line>;
export const ImageIcon = (p: P) => <Line {...p}><Rect x={4} y={4} width={16} height={16} rx={3} /><Circle cx={9} cy={9.5} r={1.6} /><Path d="M5 17l4.5-4.5 3.5 3.5 2.5-2.5L20 17.5" /></Line>;
export const SparkleIcon = (p: P) => <Line {...p}><Path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" /><Path d="M18.5 16v4M16.5 18h4" /></Line>;
export const TrashIcon = (p: P) => <Line {...p}><Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" /></Line>;
export const ShapesIcon = (p: P) => <Line {...p}><Circle cx={7.5} cy={7.5} r={3.5} /><Path d="M16.5 3.5l4 7h-8z" /><Rect x={4} y={14} width={7} height={7} rx={1.5} /><Path d="M17.5 14l3.5 3.5-3.5 3.5-3.5-3.5z" /></Line>;
export const EyeIcon = (p: P) => <Line {...p}><Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><Circle cx={12} cy={12} r={3} /></Line>;
export const PhonesIcon = (p: P) => <Line {...p}><Rect x={3} y={5} width={8} height={14} rx={2} /><Rect x={13} y={3} width={8} height={14} rx={2} /><Path d="M6 16.5h2M16 14.5h2" /></Line>;
export const MicLineIcon = (p: P) => <Line {...p}><Rect x={9} y={3} width={6} height={11} rx={3} /><Path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></Line>;
export const ReviewIcon = (p: P) => <Line {...p}><Rect x={4} y={4} width={16} height={16} rx={3} /><Path d="M8 12.5l2.5 2.5L16 9.5" /></Line>;
export const EditIcon = (p: P) => <Line {...p}><Path d="M4.5 19.5l1-4.2L15.8 5a2 2 0 012.8 0l.4.4a2 2 0 010 2.8L8.7 18.5l-4.2 1z" /><Path d="M13.5 7.3l3.2 3.2" /></Line>;
export const SearchIcon = (p: P) => <Line {...p}><Circle cx={10.5} cy={10.5} r={6.5} /><Path d="M15.5 15.5l5 5" /></Line>;
