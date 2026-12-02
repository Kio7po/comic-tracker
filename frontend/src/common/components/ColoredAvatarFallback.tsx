import type { ReactNode } from 'react';
import { HUE_COLOR_CLASSES, hueStyle } from '@/common/lib/hueColors';
import { cn } from '@/common/lib/utils';
import { AvatarFallback } from '@/common/components/ui/avatar';

interface ColoredAvatarFallbackProps {
  // What the color is derived from: the same seed always gives the same color.
  seed: string;
  className?: string;
  children: ReactNode;
}

// An `AvatarFallback` (what shows when there's no image or it fails to load) on a color of its own,
// so avatars without a picture can be told apart.
function ColoredAvatarFallback({ seed, className, children }: Readonly<ColoredAvatarFallbackProps>) {
  return (
    <AvatarFallback style={hueStyle(seed)} className={cn(HUE_COLOR_CLASSES, className)}>
      {children}
    </AvatarFallback>
  );
}

export default ColoredAvatarFallback;
