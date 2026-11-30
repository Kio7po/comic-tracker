import { HUE_COLOR_CLASSES, hueStyle } from '@/common/lib/hueColors';
import { cn } from '@/common/lib/utils';
import { Badge } from '@/common/components/ui/badge';

// The short code of a locale ("es-MX" -> "ES") on a color of its own per language, so two languages
// can be told apart at a glance. The region doesn't change the color: "es-ES" and "es-MX" match.
function LanguageBadge({ locale, className }: Readonly<{ locale: string; className?: string }>) {
  const language = locale.split('-')[0];

  return (
    <Badge variant="outline" style={hueStyle(language)} className={cn('border-transparent', HUE_COLOR_CLASSES, className)}>
      {language.toUpperCase()}
    </Badge>
  );
}

export default LanguageBadge;
