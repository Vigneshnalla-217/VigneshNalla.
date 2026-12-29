/**
 * Centralized Website Configuration for Vignesh Nalla.
 *
 * Update personal details, studio name, portrait, intro video paths,
 * story copy, navigation, and social links here without touching UI components.
 */

export interface StoryPillar {
  title: string;
  detail: string;
}

export const portfolioConfig = {
  brand: {
    monogram: 'VN',
    domain: 'vigneshnalla.vercel.app',
    studioName: '[YOUR STUDIO NAME]',
    signature: 'FOUNDER · [YOUR STUDIO NAME]',
  },

  personal: {
    greeting: 'Founder · [YOUR STUDIO NAME]',
    fullName: 'VIGNESH NALLA',
    displayName: 'Vignesh Nalla',
    title: 'Founder, [YOUR STUDIO NAME]',
    heroIntro:
      'Founder of [YOUR STUDIO NAME], building focused ideas with clarity and discipline.',
    // Set to a file path (e.g. '/Vignesh-Nalla-Profile.pdf') when ready.
    // While null, the download button stays hidden.
    resumeUrl: null as string | null,
    resumeLabel: 'Download Profile',
    profilePhoto: {
      // Drop a transparent-background PNG named vignesh-cutout.png into public/assets/
      // to switch into floating aurora cutout mode automatically.
      cutoutSrc: '/assets/vignesh-cutout.png',
      webp800: '/assets/vignesh-portrait-800.webp',
      webp480: '/assets/vignesh-portrait-480.webp',
      avif800: '/assets/vignesh-portrait-800.avif',
      avif480: '/assets/vignesh-portrait-480.avif',
      width: 800,
      height: 800,
      alt: 'Portrait of Vignesh Nalla, founder of [YOUR STUDIO NAME], wearing a dark blazer and white shirt',
    },
  },

  introVideo: {
    webmSrc: '/assets/aistudio/hero-intro_8a88b55d.webm',
    mp4Src: '/assets/aistudio/hero-intro_a81c7f53.mp4',
    posterSrc: '/assets/aistudio/hero-intro-poster_8768d3ea.jpg',
    label: 'Intro film for Vignesh Nalla',
  },

  social: {
    email: 'vigneshnalla28@gmail.com',
    githubUrl: 'https://github.com/Vigneshnalla-217',
    githubHandle: 'Vigneshnalla-217',
    instagramUrl: 'https://www.instagram.com/imvigneshnalla/',
    instagramHandle: '@imvigneshnalla',
    linkedinUrl: null as string | null,
  },

  navigation: [
    { id: 'founder', label: 'Founder' },
    { id: 'story', label: 'Story' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'contact', label: 'Contact' },
  ],

  about: {
    heading: 'Building My Future, One Line at a Time.',
    subline:
      'Leading [YOUR STUDIO NAME] with clear direction, steady execution, and lasting craft.',
    paragraphs: [
      "I'm Vignesh Nalla, founder of [YOUR STUDIO NAME].",
      'I focus on turning clear ideas into thoughtful work built to last.',
    ],
    pillars: [
      {
        title: 'Vision',
        detail: 'Setting a clear direction and keeping every decision aligned.',
      },
      {
        title: 'Execution',
        detail: 'Moving ideas forward through consistent, focused effort.',
      },
      {
        title: 'Craft',
        detail: 'Caring about clarity, detail, and quality in every outcome.',
      },
    ] satisfies StoryPillar[],
  },

  gallery: {
    heading: 'Selected Visuals',
    subline: 'Portraits and visual moodframes from the studio and workspace.',
  },

  contact: {
    heading: "Have an Idea? Let's Connect.",
    subheading:
      'For studio inquiries, partnerships, or a direct conversation, reach out anytime.',
  },
} as const;
