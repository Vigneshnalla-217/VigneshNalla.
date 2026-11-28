interface AIToolLogoProps {
  id: string;
  name: string;
  className?: string;
}

const REAL_LOGO_PATHS: Record<string, string> = {
  chatgpt: '/assets/ai-logos/chatgpt.png',
  gemini: '/assets/ai-logos/gemini.png',
  claude: '/assets/ai-logos/claude.png',
  'github-copilot': '/assets/ai-logos/github-copilot.png',
  cursor: '/assets/ai-logos/cursor.png',
  perplexity: '/assets/ai-logos/perplexity.png',
  lovable: '/assets/ai-logos/lovable.png',
  bolt: '/assets/ai-logos/bolt.png',
};

export function AIToolLogo({ id, name, className = 'h-full w-full' }: AIToolLogoProps) {
  const logoSrc = REAL_LOGO_PATHS[id];

  if (logoSrc) {
    return (
      <img
        src={logoSrc}
        alt={`${name} official logo`}
        width={205}
        height={205}
        loading="lazy"
        decoding="async"
        className={`${className} rounded-[10px] object-cover`}
      />
    );
  }

  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-label={`${name} official logo`}>
      <rect width="40" height="40" rx="10" fill="#09090B" />
      <path d="M9 13H13L17.2 24.2L21.4 13H25L18.8 28H15.6L9 13Z" fill="#FFFFFF" />
      <rect x="25.5" y="13" width="6.5" height="15" rx="3.25" stroke="#FFFFFF" strokeWidth="2.2" />
    </svg>
  );
}
