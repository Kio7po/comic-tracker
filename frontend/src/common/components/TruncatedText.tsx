import { useEffect, useRef, useState } from 'react';
import { cn } from '@/common/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/common/components/ui/tooltip';

interface TruncatedTextProps {
  text: string;
  className?: string;
  /** How many lines the text may take before being cut with an ellipsis. */
  lines?: 1 | 2;
}

// Tailwind only generates classes it can read literally, so they can't be built from `lines`.
const CLAMP_CLASS = { 1: 'truncate', 2: 'line-clamp-2' } as const;

function TruncatedText({ text, className, lines = 1 }: Readonly<TruncatedTextProps>) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const textElement = textRef.current;
    if (!textElement) return;

    const checkTruncation = () => {
      // Width for the single-line cut, height for the multi-line one.
      setIsTruncated(
        textElement.scrollWidth > textElement.clientWidth || textElement.scrollHeight > textElement.clientHeight,
      );
    };

    checkTruncation();
    const resizeObserver = new ResizeObserver(checkTruncation);
    resizeObserver.observe(textElement);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <Tooltip disabled={!isTruncated}>
      <TooltipTrigger render={<p ref={textRef} className={cn(CLAMP_CLASS[lines], 'text-left', className)} />}>
        {text}
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}

export default TruncatedText;
