import { useState } from 'react';

interface AIToolLogoProps {
  id: string;
  name: string;
  brandColor: string;
  size?: 'sm' | 'md';
}

const AVAILABLE_LOGOS = new Set([
  'bolt',
  'chatgpt',
  'claude',
  'cursor',
  'gemini',
  'github-copilot',
  'lovable',
  'perplexity',
]);

export function AIToolLogo({ id, name, brandColor, size = 'md' }: AIToolLogoProps) {
  const [failed, setFailed] = useState(false);
  const hasLogo = AVAILABLE_LOGOS.has(id) && !failed;
  const dims = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const imgDims = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';

  return (
    <div
      className={`flex ${dims} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)]`}
      style={hasLogo ? undefined : { borderColor: `${brandColor}55` }}
    >
      {hasLogo ? (
        <img
          src={`/assets/ai-logos/${id}.png`}
          alt={`${name} logo`}
          width={24}
          height={24}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`${imgDims} object-contain`}
        />
      ) : (
        <span
          className="font-mono text-xs font-bold"
          style={{ color: brandColor }}
        >
          {name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}
