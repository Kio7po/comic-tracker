import { cn } from '@/common/lib/utils';
import ColoredAvatarFallback from '@/common/components/ColoredAvatarFallback';
import { Avatar, AvatarImage } from '@/common/components/ui/avatar';

interface SourceIconProps {
  name: string;
  iconUrl: string | null | undefined;
  // Sets the size (and, if wanted, the corner radius and the initial's text size) from outside.
  className?: string;
}

// The icon of a reading source, the same everywhere it's shown. When there's no icon, or it fails to
// load, the site's initial shows instead on a color of its own, derived from its name.
function SourceIcon({ name, iconUrl, className }: Readonly<SourceIconProps>) {
  return (
    <Avatar className={cn('rounded-md text-sm after:rounded-[inherit]', className)}>
      <AvatarImage src={iconUrl ?? undefined} alt="" className="rounded-[inherit]" />
      <ColoredAvatarFallback seed={name} className="rounded-[inherit] text-[length:inherit]">
        {name.charAt(0).toUpperCase()}
      </ColoredAvatarFallback>
    </Avatar>
  );
}

export default SourceIcon;
