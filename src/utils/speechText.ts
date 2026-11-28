const LANGUAGE_NAMES: Record<string, string> = {
  py: 'Python',
  python: 'Python',
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TypeScript React',
  jsx: 'JavaScript React',
  java: 'Java',
  cpp: 'C plus plus',
  'c++': 'C plus plus',
  c: 'C',
  cs: 'C sharp',
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  json: 'JSON',
};

function formatCodeLanguage(rawLang: string): string {
  const key = rawLang.trim().toLowerCase();
  if (!key) return '';
  return LANGUAGE_NAMES[key] || key;
}

function normalizeInlineMath(rawTex: string): string {
  let tex = rawTex.trim();
  if (!tex) return '';

  // Convert common LaTeX constructs into natural spoken English
  for (let i = 0; i < 3; i += 1) {
    const prev = tex;
    tex = tex
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 over $2')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'square root of $1');
    if (tex === prev) break;
  }

  tex = tex
    .replace(/\^2(?![0-9a-zA-Z])/g, ' squared')
    .replace(/\^3(?![0-9a-zA-Z])/g, ' cubed')
    .replace(/\^\{([^{}]+)\}/g, ' to the power of $1')
    .replace(/_\{([^{}]+)\}/g, ' sub $1')
    .replace(/\\times/g, ' times ')
    .replace(/\\cdot/g, ' times ')
    .replace(/\\div/g, ' divided by ')
    .replace(/\\pm/g, ' plus or minus ')
    .replace(/\\neq|\\ne/g, ' is not equal to ')
    .replace(/\\leq|\\le/g, ' is less than or equal to ')
    .replace(/\\geq|\\ge/g, ' is greater than or equal to ')
    .replace(/\\approx/g, ' is approximately ')
    .replace(/\\rightarrow|\\to/g, ' approaches ')
    .replace(/\\infty/g, ' infinity ')
    .replace(/\\alpha/g, ' alpha ')
    .replace(/\\beta/g, ' beta ')
    .replace(/\\gamma/g, ' gamma ')
    .replace(/\\delta|\\Delta/g, ' delta ')
    .replace(/\\theta/g, ' theta ')
    .replace(/\\lambda/g, ' lambda ')
    .replace(/\\mu/g, ' mu ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\sigma/g, ' sigma ')
    .replace(/\\omega|\\Omega/g, ' omega ')
    .replace(/\\sin/g, ' sine ')
    .replace(/\\cos/g, ' cosine ')
    .replace(/\\tan/g, ' tangent ')
    .replace(/\\log/g, ' log ')
    .replace(/\\ln/g, ' natural log ')
    .replace(/\\sum/g, ' sum of ')
    .replace(/\\int/g, ' integral of ')
    .replace(/\\text\{([^{}]+)\}/g, ' $1 ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, ' ')
    .replace(/\s=\s|=/g, ' equals ')
    .replace(/\s\+\s|\+/g, ' plus ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/≤/g, ' less than or equal to ')
    .replace(/≥/g, ' greater than or equal to ')
    .replace(/≠/g, ' not equal to ')
    .replace(/≈/g, ' approximately ');

  return tex.replace(/\s+/g, ' ').trim();
}

/**
 * Converts Markdown + LaTeX + fenced code answers into clean, natural spoken prose.
 * Replaces code blocks and display equations with concise spoken summaries.
 */
export function normalizeTextForSpeech(rawText: string): string {
  if (!rawText) return '';

  let text = rawText.replace(/\r\n/g, '\n');

  // 1. Replace fenced code blocks with concise spoken summaries
  text = text.replace(/```([a-zA-Z0-9_+-]*)\n?[\s\S]*?```/g, (_match, lang: string) => {
    const formatted = formatCodeLanguage(lang || '');
    return formatted
      ? `\nCode example in ${formatted} omitted.\n`
      : '\nCode example omitted.\n';
  });

  // Handle unclosed trailing code fence safely
  text = text.replace(/```([a-zA-Z0-9_+-]*)\n?[\s\S]*$/g, (_match, lang: string) => {
    const formatted = formatCodeLanguage(lang || '');
    return formatted
      ? `\nCode example in ${formatted} omitted.\n`
      : '\nCode example omitted.\n';
  });

  // 2. Replace display math blocks ($$...$$ and \[...\]) with concise spoken summaries
  text = text.replace(/\$\$[\s\S]+?\$\$/g, ' Mathematical formula. ');
  text = text.replace(/\\\[[\s\S]+?\\\]/g, ' Mathematical formula. ');

  // 3. Simplify inline math (\(...\) and $...$) into natural words
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_m, tex: string) => {
    const spoken = normalizeInlineMath(tex);
    return spoken ? ` ${spoken} ` : ' mathematical expression ';
  });
  text = text.replace(/(^|[^\\])\$([^$\n]+?)\$/g, (_m, prefix: string, tex: string) => {
    const spoken = normalizeInlineMath(tex);
    return `${prefix}${spoken ? ` ${spoken} ` : ' formula '}`;
  });

  // 4. Convert Markdown links [label](url) -> label, and strip raw URLs cleanly
  text = text.replace(/\[([^\]]+)\]\((?:[^)\s]+)\)/g, '$1');
  text = text.replace(/https?:\/\/[^\s)]+/g, 'web link');

  // 5. Strip Markdown structural formatting while keeping sentence pauses natural
  text = text
    .replace(/^\s{0,3}#{1,6}\s+(.+)$/gm, '$1.')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
    .replace(/__([^_\n]+?)__/g, '$1')
    .replace(/\*([^*\n]+?)\*/g, '$1')
    .replace(/~~([^~\n]+?)~~/g, '$1')
    .replace(/[*_`~]/g, '');

  // 6. Collapse extra line breaks into clean pauses
  text = text
    .replace(/\n{2,}/g, '. ')
    .replace(/\n+/g, ', ')
    .replace(/(\.\s*){2,}/g, '. ')
    .replace(/,\s*\./g, '.')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return text;
}

/**
 * Splits normalized spoken text into sentence-sized chunks (~200 chars max)
 * to avoid Chromium's ~15-second long-utterance cutoff bug.
 */
export function splitIntoSpeechChunks(text: string, maxChunkLength = 200): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const sentenceCandidates = clean.match(/[^.!?]+[.!?]*\s*/g) ?? [clean];
  const chunks: string[] = [];
  let current = '';

  const pushOversizedSegment = (segment: string) => {
    const words = segment.trim().split(/\s+/);
    let piece = '';
    for (const word of words) {
      if (!piece) {
        piece = word;
      } else if (piece.length + 1 + word.length <= maxChunkLength) {
        piece += ` ${word}`;
      } else {
        chunks.push(piece);
        piece = word;
      }
    }
    if (piece) chunks.push(piece);
  };

  for (const rawSentence of sentenceCandidates) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if (sentence.length > maxChunkLength) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      // Try splitting on commas/semicolons before falling back to word boundaries
      const clauses = sentence.split(/(?<=[,;:])\s+/);
      let clauseBuffer = '';
      for (const clause of clauses) {
        if (clause.length > maxChunkLength) {
          if (clauseBuffer) {
            chunks.push(clauseBuffer);
            clauseBuffer = '';
          }
          pushOversizedSegment(clause);
        } else if (!clauseBuffer) {
          clauseBuffer = clause;
        } else if (clauseBuffer.length + 1 + clause.length <= maxChunkLength) {
          clauseBuffer += ` ${clause}`;
        } else {
          chunks.push(clauseBuffer);
          clauseBuffer = clause;
        }
      }
      if (clauseBuffer) chunks.push(clauseBuffer);
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxChunkLength) {
      current += ` ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}
