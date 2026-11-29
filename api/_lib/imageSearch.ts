import { ChatImage, GroundingSource, isSafeHttpUrl } from './providers/types.js';
import { fetchWithTimeout } from './security.js';

const VISUAL_INTENT_REGEX =
  /\b(image|images|photo|photos|picture|pictures|diagram|diagrams|illustration|illustrations|chart|charts|map|maps|structure|anatomy|morphology|parts of|layers of|labeled|label|working of|mechanism of|cycle|system|organ|heart|brain|lung|lungs|kidney|nephron|neuron|synapse|eye|ear|skeleton|skull|cell|mitochondria|chloroplast|mitosis|meiosis|dna|rna|chromosome|atom|molecule|orbital|solar system|planet|galaxy|volcano|earthquake|tectonic|photosynthesis|respiration|circuit|pendulum|prism|lens|mirror|telescope|microscope|flower|stamen|leaf|digestive|circulatory|respiratory|nervous|skeletal|endocrine|periodic table|pyramid|architecture)\b/i;

const NON_VISUAL_PREFIX_REGEX =
  /^(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank you|who\s+(developed|built|created|made)\s+you|who\s+is\s+vignesh|write\s+(a\s+)?(python|java|js|javascript|ts|c\+\+|html|css|sql)\b)/i;

function isPrivateOrDisallowedHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || /^169\.254\./.test(host)) {
    return true;
  }
  if (/^fc00:|^fd00:|^fe80:/i.test(host)) {
    return true;
  }
  return false;
}

function validateExternalWebUrl(raw: unknown): URL | null {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (isPrivateOrDisallowedHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function shouldFetchEducationalImages(question: string): boolean {
  const clean = question.trim();
  if (clean.length < 4 || clean.length > 500) return false;
  if (NON_VISUAL_PREFIX_REGEX.test(clean)) return false;
  return VISUAL_INTENT_REGEX.test(clean);
}

function extractVisualSearchTopic(question: string): string {
  let topic = question
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(
      /^(please\s+)?(can you\s+|could you\s+)?(explain|describe|show me|give me|find|what is|what are|how does|tell me about|draw|diagram of|image of|images of|photo of|photos of|picture of|pictures of)\s+/i,
      ''
    )
    .replace(/^(the\s+)?(structure|anatomy|diagram|parts|layers|working|mechanism)\s+(of\s+)?/i, '')
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/[?!.,;:]+$/g, '')
    .trim();

  if (topic.length < 2) {
    topic = question.slice(0, 80).trim();
  }

  // Disambiguate common school biology/science topics for sharper educational results
  if (/^heart$/i.test(topic)) return 'human heart anatomy';
  if (/^brain$/i.test(topic)) return 'human brain anatomy';
  if (/^eye$/i.test(topic)) return 'human eye anatomy';
  if (/^ear$/i.test(topic)) return 'human ear anatomy';
  if (/^kidney$/i.test(topic)) return 'human kidney anatomy';
  if (/^cell$/i.test(topic)) return 'animal cell structure';
  if (/^atom$/i.test(topic)) return 'atom structure diagram';

  return topic.slice(0, 90);
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isUsableImageFilename(url: string, mime?: string): boolean {
  const lowerUrl = url.toLowerCase();
  if (/\.pdf|\.ogg|\.ogv|\.webm|\.mp4|\.mp3|\.wav|\.djvu/i.test(lowerUrl)) {
    return false;
  }
  if (/logo|favicon|icon|sprite|spacer|pixel|badge|avatar|blank|flag_of/i.test(lowerUrl)) {
    return false;
  }
  if (mime) {
    const m = mime.toLowerCase();
    if (!m.startsWith('image/') && !m.includes('svg')) return false;
  }
  return true;
}

async function fetchWikipediaTopicImages(topic: string): Promise<ChatImage[]> {
  try {
    const endpoint =
      `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(topic)}&gsrlimit=4` +
      `&prop=pageimages|info&inprop=url&pithumbsize=960&format=json&origin=*`;

    const res = await fetchWithTimeout(
      endpoint,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'VigneshPortfolioEducationalBot/1.0 (https://vigneshnalla.vercel.app)',
        },
      },
      3800
    );

    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            fullurl?: string;
            thumbnail?: { source?: string; width?: number; height?: number };
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    const stopWords = new Set(['human', 'anatomy', 'diagram', 'structure', 'system', 'the', 'and', 'for', 'with']);
    const coreWords = topic
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    const out: ChatImage[] = [];
    for (const page of pages) {
      const thumb = page.thumbnail?.source;
      const width = page.thumbnail?.width ?? 0;
      const height = page.thumbnail?.height ?? 0;
      if (!thumb || width < 180 || height < 140) continue;
      if (!validateExternalWebUrl(thumb) || !isUsableImageFilename(thumb)) continue;

      const lowerTitle = (page.title || '').toLowerCase();
      if (coreWords.length > 0 && !coreWords.some((kw) => lowerTitle.includes(kw))) {
        continue;
      }

      const sourceUrl =
        validateExternalWebUrl(page.fullurl)?.toString() ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent((page.title || topic).replace(/\s+/g, '_'))}`;

      out.push({
        url: thumb,
        title: (page.title || topic).slice(0, 90),
        sourceName: 'Wikipedia',
        sourceUrl,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchWikimediaCommonsDiagrams(topic: string): Promise<ChatImage[]> {
  try {
    const searchQuery = /\b(diagram|anatomy|structure|map|chart)\b/i.test(topic)
      ? topic
      : `${topic} diagram`;

    const endpoint =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
      `&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=6` +
      `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960&format=json&origin=*`;

    const res = await fetchWithTimeout(
      endpoint,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'VigneshPortfolioEducationalBot/1.0 (https://vigneshnalla.vercel.app)',
        },
      },
      4000
    );

    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            imageinfo?: Array<{
              url?: string;
              thumburl?: string;
              descriptionurl?: string;
              width?: number;
              height?: number;
              mime?: string;
              extmetadata?: {
                ObjectName?: { value?: string };
                ImageDescription?: { value?: string };
              };
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    const out: ChatImage[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      // Prefer PNG-rasterized thumbnail URL (especially important for Wikimedia .svg files)
      const imgUrl = info.thumburl || info.url;
      if (!imgUrl || !validateExternalWebUrl(imgUrl)) continue;
      if (!isUsableImageFilename(imgUrl, info.mime)) continue;
      if ((info.width ?? 0) < 200 || (info.height ?? 0) < 150) continue;

      const rawLabel =
        info.extmetadata?.ObjectName?.value ||
        page.title?.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') ||
        topic;

      const cleanTitle = stripHtmlTags(rawLabel).slice(0, 90) || topic;
      const descUrl =
        validateExternalWebUrl(info.descriptionurl)?.toString() || 'https://commons.wikimedia.org';

      out.push({
        url: imgUrl,
        title: cleanTitle,
        sourceName: 'Wikimedia Commons',
        sourceUrl: descUrl,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchOgImageFromGroundedPage(source: GroundingSource): Promise<ChatImage | null> {
  const parsedPage = validateExternalWebUrl(source.url);
  if (!parsedPage) return null;
  if (parsedPage.hostname.includes('wikipedia.org') || parsedPage.hostname.includes('wikimedia.org')) {
    return null;
  }

  try {
    const res = await fetchWithTimeout(
      parsedPage.toString(),
      {
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': 'VigneshPortfolioEducationalBot/1.0 (https://vigneshnalla.vercel.app)',
        },
        redirect: 'follow',
      },
      2600
    );

    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return null;

    const html = (await res.text()).slice(0, 48000);
    const metaMatch =
      /<meta[^>]+(?:property=["']og:image["']|name=["']twitter:image["'])[^>]+content=["']([^"']+)["']/i.exec(
        html
      ) ||
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property=["']og:image["']|name=["']twitter:image["'])/i.exec(
        html
      );

    if (!metaMatch?.[1]) return null;
    const resolved = new URL(metaMatch[1].trim(), parsedPage.origin).toString();
    if (!validateExternalWebUrl(resolved) || !isUsableImageFilename(resolved)) {
      return null;
    }

    return {
      url: resolved,
      title: source.title.slice(0, 90),
      sourceName: parsedPage.hostname.replace(/^www\./, ''),
      sourceUrl: parsedPage.toString(),
    };
  } catch {
    return null;
  }
}

export async function fetchEducationalImages(
  question: string,
  groundedSources: GroundingSource[],
  signal?: AbortSignal
): Promise<ChatImage[]> {
  if (signal?.aborted || !shouldFetchEducationalImages(question)) {
    return [];
  }

  const topic = extractVisualSearchTopic(question);

  const [wikiImages, commonsImages, ogCandidates] = await Promise.all([
    fetchWikipediaTopicImages(topic),
    fetchWikimediaCommonsDiagrams(topic),
    Promise.all(groundedSources.slice(0, 2).map((src) => fetchOgImageFromGroundedPage(src))),
  ]);

  if (signal?.aborted) return [];

  // Interleave sources so students see images from different educational websites when available
  const combined: ChatImage[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (img: ChatImage | null | undefined) => {
    if (!img || seenUrls.has(img.url)) return;
    seenUrls.add(img.url);
    combined.push(img);
  };

  pushUnique(commonsImages[0]);
  pushUnique(wikiImages[0]);
  for (const og of ogCandidates) pushUnique(og);
  pushUnique(commonsImages[1]);
  pushUnique(wikiImages[1]);
  pushUnique(commonsImages[2]);

  return combined.slice(0, 4);
}
