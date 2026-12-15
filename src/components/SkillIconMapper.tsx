import {
  BookOpen,
  Code2,
  Languages,
  Mic,
  Music,
  Palette,
  Sparkles,
} from 'lucide-react';

export type QuickSkillKey =
  | 'HTML5'
  | 'CSS3'
  | 'JavaScript'
  | 'TypeScript'
  | 'React'
  | 'Dance'
  | 'Singing'
  | 'Music'
  | 'Design'
  | 'Academics'
  | 'Languages';

export interface SkillMeta {
  key: QuickSkillKey;
  label: string;
  badgeBg: string;
  badgeBorder: string;
  textColor: string;
}

export const QUICK_SKILL_FILTERS: Array<{
  key: QuickSkillKey;
  label: string;
  matchTerms: string[];
}> = [
  { key: 'HTML5', label: 'HTML5', matchTerms: ['html5', 'html'] },
  { key: 'CSS3', label: 'CSS3', matchTerms: ['css3', 'css'] },
  { key: 'JavaScript', label: 'JavaScript', matchTerms: ['javascript', 'js'] },
  { key: 'TypeScript', label: 'TypeScript', matchTerms: ['typescript'] },
  { key: 'React', label: 'React', matchTerms: ['react'] },
  { key: 'Dance', label: 'Dance', matchTerms: ['dance', 'choreography', 'hip-hop'] },
  { key: 'Singing', label: 'Singing', matchTerms: ['singing', 'vocal', 'harmonization'] },
  { key: 'Music', label: 'Music', matchTerms: ['music', 'guitar', 'songwriting', 'chord'] },
  { key: 'Design', label: 'Design', matchTerms: ['design', 'figma', 'ui'] },
  { key: 'Academics', label: 'Academics', matchTerms: ['academics', 'algebra', 'sql', 'writing', 'math'] },
  { key: 'Languages', label: 'Languages', matchTerms: ['languages', 'spanish'] },
];

export function resolveSkillKey(title: string, category: string): QuickSkillKey {
  const hay = `${title} ${category}`.toLowerCase();
  if (hay.includes('html')) return 'HTML5';
  if (hay.includes('css')) return 'CSS3';
  if (hay.includes('react')) return 'React';
  if (hay.includes('typescript')) return 'TypeScript';
  if (hay.includes('javascript')) return 'JavaScript';
  if (hay.includes('figma') || hay.includes('ui') || category === 'Design') return 'Design';
  if (hay.includes('dance') || hay.includes('hip-hop') || category === 'Dance') return 'Dance';
  if (hay.includes('vocal') || hay.includes('singing') || hay.includes('harmonization') || category === 'Singing') return 'Singing';
  if (hay.includes('guitar') || hay.includes('chord') || hay.includes('songwriting') || category === 'Music') return 'Music';
  if (hay.includes('spanish') || category === 'Languages') return 'Languages';
  if (category === 'Academics' || hay.includes('algebra') || hay.includes('sql') || hay.includes('writing')) {
    return 'Academics';
  }
  return 'JavaScript';
}

export function getSkillBadgeStyle(key: QuickSkillKey): {
  boxClass: string;
  accentText: string;
} {
  switch (key) {
    case 'HTML5':
      return {
        boxClass: 'bg-orange-500/15 border-orange-500/30 text-orange-400',
        accentText: 'text-orange-400',
      };
    case 'CSS3':
      return {
        boxClass: 'bg-blue-500/15 border-blue-500/30 text-blue-400',
        accentText: 'text-blue-400',
      };
    case 'JavaScript':
      return {
        boxClass: 'bg-amber-400/15 border-amber-400/30 text-amber-300',
        accentText: 'text-amber-300',
      };
    case 'TypeScript':
      return {
        boxClass: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
        accentText: 'text-sky-400',
      };
    case 'React':
      return {
        boxClass: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
        accentText: 'text-cyan-400',
      };
    case 'Design':
      return {
        boxClass: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300',
        accentText: 'text-indigo-300',
      };
    case 'Dance':
      return {
        boxClass: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
        accentText: 'text-purple-400',
      };
    case 'Singing':
      return {
        boxClass: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
        accentText: 'text-rose-400',
      };
    case 'Music':
      return {
        boxClass: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
        accentText: 'text-emerald-400',
      };
    case 'Academics':
      return {
        boxClass: 'bg-teal-500/15 border-teal-500/30 text-teal-400',
        accentText: 'text-teal-400',
      };
    case 'Languages':
      return {
        boxClass: 'bg-pink-500/15 border-pink-500/30 text-pink-400',
        accentText: 'text-pink-400',
      };
  }
}

interface SkillIconProps {
  title?: string;
  category?: string;
  skillKey?: QuickSkillKey;
  size?: 'sm' | 'md' | 'lg';
}

export function SkillIcon({
  title = '',
  category = '',
  skillKey,
  size = 'md',
}: SkillIconProps) {
  const key = skillKey ?? resolveSkillKey(title, category);
  const { boxClass } = getSkillBadgeStyle(key);
  const lowerTitle = title.toLowerCase();

  const iconSizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const deviconSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const renderGlyph = () => {
    // Dual HTML5 + CSS3 badge for combined HTML5 & CSS3 offers
    if (lowerTitle.includes('html5') && lowerTitle.includes('css3') && !skillKey) {
      return (
        <span className="flex items-center gap-1" aria-hidden="true">
          <i className={`devicon-html5-plain colored ${size === 'sm' ? 'text-sm' : 'text-lg'}`} />
          <i className={`devicon-css3-plain colored ${size === 'sm' ? 'text-sm' : 'text-lg'}`} />
        </span>
      );
    }

    switch (key) {
      case 'HTML5':
        return <i className={`devicon-html5-plain colored ${deviconSize}`} aria-hidden="true" />;
      case 'CSS3':
        return <i className={`devicon-css3-plain colored ${deviconSize}`} aria-hidden="true" />;
      case 'JavaScript':
        return <i className={`devicon-javascript-plain colored ${deviconSize}`} aria-hidden="true" />;
      case 'TypeScript':
        return <i className={`devicon-typescript-plain colored ${deviconSize}`} aria-hidden="true" />;
      case 'React':
        return <i className={`devicon-react-original colored ${deviconSize}`} aria-hidden="true" />;
      case 'Design':
        if (lowerTitle.includes('figma') || !title) {
          return <i className={`devicon-figma-plain colored ${deviconSize}`} aria-hidden="true" />;
        }
        return <Palette className={iconSizeClass} aria-hidden="true" />;
      case 'Dance':
        return <Sparkles className={iconSizeClass} aria-hidden="true" />;
      case 'Singing':
        return <Mic className={iconSizeClass} aria-hidden="true" />;
      case 'Music':
        return <Music className={iconSizeClass} aria-hidden="true" />;
      case 'Academics':
        if (lowerTitle.includes('sql')) {
          return <i className={`devicon-postgresql-plain colored ${deviconSize}`} aria-hidden="true" />;
        }
        return <BookOpen className={iconSizeClass} aria-hidden="true" />;
      case 'Languages':
        return <Languages className={iconSizeClass} aria-hidden="true" />;
      default:
        return <Code2 className={iconSizeClass} aria-hidden="true" />;
    }
  };

  if (size === 'sm') {
    return (
      <span className="inline-flex shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-110">
        {renderGlyph()}
      </span>
    );
  }

  const containerSize =
    size === 'lg'
      ? 'h-12 w-12 rounded-xl border px-2'
      : 'h-10 min-w-10 rounded-lg border px-2';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-110 ${containerSize} ${boxClass}`}
    >
      {renderGlyph()}
    </span>
  );
}
