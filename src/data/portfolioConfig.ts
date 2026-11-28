/**
 * Centralized Portfolio Configuration for Vignesh Nalla.
 *
 * Update any personal details, profile photo, resume URL, skills, AI tools,
 * AI concepts, projects, education entries, certifications, goals,
 * or social links here without touching UI component files.
 */

export interface SkillItem {
  id: string;
  name: string;
  status: 'Currently Learning' | 'Practicing' | 'Proficient';
  tagline: string;
  focusAreas: string[];
  sampleCode: string;
  sampleOutput: string;
  codeLanguage: string;
  accentHex: string;
}

export interface LearningTopic {
  id: string;
  title: string;
  track: 'Python' | 'Java' | 'MPC & CS' | 'AI & Web';
  stage: 'Done' | 'Learning' | 'Next';
  note: string;
}

export interface PythonPlaygroundSnippet {
  id: string;
  title: string;
  tag: string;
  code: string;
}

export type AIToolCategory = 'Currently Using' | 'Learning' | 'Interested in Exploring';

export interface AIToolItem {
  id: string;
  name: string;
  category: AIToolCategory;
  role: string;
  summary: string;
  learningFocus: string;
  url: string;
  brandColor: string;
}

export interface AIConceptItem {
  id: string;
  title: string;
  status: 'Currently Learning' | 'Exploring Concept';
  summary: string;
  keyFocus: string[];
}

export interface PlannedAIProject {
  id: string;
  title: string;
  status: 'Coming Soon';
  category: string;
  summary: string;
  plannedStack: string[];
  goals: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  stageLabel: 'Starter Concept · Coming Soon' | 'In Progress' | 'Completed';
  summary: string;
  plannedScope: string[];
  technologies: string[];
  visualTheme: 'python' | 'java' | 'portfolio';
  liveUrl: string | null;
  githubUrl: string | null;
}

export interface JourneyStage {
  id: string;
  stepNumber: string;
  phase: 'Now' | 'Next' | 'Future';
  phaseLabel: string;
  title: string;
  summary: string;
  highlights: string[];
  isCurrent?: boolean;
}

export interface EducationItem {
  id: string;
  level: string;
  stream: string;
  timeframe: string;
  description: string;
  subjects: string[];
  isCurrent: boolean;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialUrl?: string;
}

export interface GoalItem {
  id: string;
  index: string;
  title: string;
  description: string;
  category: string;
}

export const portfolioConfig = {
  brand: {
    monogram: 'VN',
    domain: 'vigneshnalla.com',
    signature: 'DESIGNED & BUILT BY VIGNESH',
  },

  personal: {
    greeting: "HELLO, WORLD. I'M",
    fullName: 'VIGNESH NALLA',
    displayName: 'Vignesh Nalla',
    title: 'Student & Aspiring Software Developer',
    typingPhrases: [
      'Student & Aspiring Software Developer',
      'Intermediate 2nd Year · MPC Stream',
      'Learning Python, Java & AI Foundations',
    ],
    heroIntro:
      'Curious mind. Future-focused. Currently exploring the world of code and artificial intelligence through Python and Java, one idea at a time.',
    // Set to a file path (e.g. '/Vignesh-Nalla-Resume.pdf') when your resume is ready.
    // While null, the download button stays automatically hidden.
    resumeUrl: null as string | null,
    resumeLabel: 'Download Resume',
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
      alt: 'Portrait of Vignesh Nalla wearing a dark blazer and white collared shirt',
    },
    floatingHighlights: [
      { label: 'Education', value: 'MPC · 2nd Year' },
      { label: 'Current Stack', value: 'Python & Java' },
    ],
    heroCodeSnippets: [
      {
        label: 'learn.py',
        language: 'Python',
        lines: [
          'def solve_step(topic: str) -> str:',
          '    return f"Mastering {topic} one line at a time"',
          '',
          'print(solve_step("Python & MPC Logic"))',
        ],
      },
      {
        label: 'Builder.java',
        language: 'Java',
        lines: [
          'public class Builder {',
          '    public static void main(String[] args) {',
          '        System.out.println("MPC -> Software Engineer");',
          '    }',
          '}',
        ],
      },
    ],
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
    { id: 'home', label: 'Home' },
    { id: 'story', label: 'Story' },
    { id: 'skills', label: 'Skills' },
    { id: 'projects', label: 'Projects' },
    { id: 'contact', label: 'Contact' },
  ],

  about: {
    heading: 'Building My Future, One Line at a Time.',
    paragraphs: [
      "I'm Vignesh Nalla, an MPC student in my second year with a growing passion for software development, artificial intelligence, and modern technology.",
      "I'm at the beginning of my coding journey, learning Python and Java while exploring how core programming concepts and AI tools work together to build useful digital experiences.",
      'I believe in staying curious, practising consistently, and getting better with every project.',
    ],
    pillars: [
      {
        title: 'Academic Foundation',
        detail:
          'Intermediate 2nd Year in MPC (Mathematics, Physics, Chemistry), strengthening analytical reasoning and structured problem solving.',
      },
      {
        title: 'Programming Focus',
        detail:
          'Building core fluency in Python and Java syntax, logic flow, functions, and object-oriented thinking from the ground up.',
      },
      {
        title: 'AI & Innovation Interest',
        detail:
          'Exploring how Generative AI, Large Language Models, and Python-based automation can augment software engineering.',
      },
      {
        title: 'Developer Mindset',
        detail:
          'Committed to honest progress, daily curiosity, clean code habits, and learning deliberately through hands-on practice.',
      },
    ],
  },

  journey: [
    {
      id: 'stage-mpc',
      stepNumber: '01',
      phase: 'Now',
      phaseLabel: 'Now · Academic Foundation',
      title: 'Intermediate 2nd Year — MPC',
      summary:
        'Developing strong mathematical intuition and scientific reasoning through Mathematics, Physics, and Chemistry.',
      highlights: ['Analytical Thinking', 'Quantitative Reasoning', 'Consistent Study Discipline'],
      isCurrent: true,
    },
    {
      id: 'stage-learning',
      stepNumber: '02',
      phase: 'Now',
      phaseLabel: 'Now · Core Languages',
      title: 'Python, Java & AI Concepts',
      summary:
        'Learning Python and Java fundamentals alongside prompt engineering and how modern AI assistants operate.',
      highlights: ['Control Flow & Functions', 'OOP Concepts', 'AI Workflow Curiosity'],
      isCurrent: true,
    },
    {
      id: 'stage-projects',
      stepNumber: '03',
      phase: 'Next',
      phaseLabel: 'Next · First Shipped Builds',
      title: 'Build practical programming & AI projects',
      summary:
        'Applying classroom logic and Python exercises to build small utilities, study assistants, and publish clean repositories on GitHub.',
      highlights: ['Python Playground', 'AI Study Assistant', 'First GitHub Repositories'],
      isCurrent: false,
    },
    {
      id: 'stage-career',
      stepNumber: '04',
      phase: 'Future',
      phaseLabel: 'Future · North Star',
      title: 'Become a professional software & AI developer',
      summary:
        'Growing into a versatile engineer capable of designing reliable software, modern web platforms, and practical AI-powered applications.',
      highlights: ['Real-World Software', 'Web Architecture', 'Applied Artificial Intelligence'],
      isCurrent: false,
    },
  ] satisfies JourneyStage[],

  education: {
    heading: 'Academic Path',
    subheading:
      'Building quantitative rigour in Mathematics and Sciences while laying the groundwork for computer science and software engineering.',
    items: [
      {
        id: 'intermediate-mpc',
        level: 'Intermediate 2nd Year',
        stream: 'Stream: MPC (Mathematics, Physics, Chemistry)',
        timeframe: 'Current Academic Stage',
        description:
          'Focused on higher-secondary mathematics, mechanics, electromagnetism, and chemical principles—developing the analytical discipline that translates directly into programming logic.',
        subjects: ['Mathematics', 'Physics', 'Chemistry'],
        isCurrent: true,
      },
    ] satisfies EducationItem[],
    certifications: [] as CertificationItem[],
  },

  goals: {
    heading: 'Where I Am Headed',
    subheading:
      'A clear roadmap of the skills, habits, and milestones guiding my transition from student to software developer.',
    items: [
      {
        id: 'goal-1',
        index: '01',
        title: 'Improve Python programming',
        description: 'Move beyond syntax basics into clean functions, data structures, and everyday automation scripts.',
        category: 'Core Language',
      },
      {
        id: 'goal-2',
        index: '02',
        title: 'Learn Java deeply',
        description: 'Master object-oriented architecture, memory concepts, and reliable application structure.',
        category: 'Core Language',
      },
      {
        id: 'goal-3',
        index: '03',
        title: 'Develop problem-solving skills',
        description: 'Pair MPC mathematical reasoning with algorithmic thinking to break complex challenges into simple steps.',
        category: 'Engineering Craft',
      },
      {
        id: 'goal-4',
        index: '04',
        title: 'Build real-world software projects',
        description: 'Turn starter ideas into complete, documented applications published openly on GitHub.',
        category: 'Execution',
      },
      {
        id: 'goal-5',
        index: '05',
        title: 'Explore web development',
        description: 'Learn how modern frontends, APIs, and responsive interfaces connect into seamless products.',
        category: 'Web & Systems',
      },
      {
        id: 'goal-6',
        index: '06',
        title: 'Understand artificial intelligence',
        description: 'Study how machine learning models, LLMs, and intelligent tools work beneath the surface.',
        category: 'Future Frontier',
      },
      {
        id: 'goal-7',
        index: '07',
        title: 'Become a professional software developer',
        description: 'Earn my place in the software industry through consistent practice, integrity, and meaningful work.',
        category: 'North Star',
      },
    ] satisfies GoalItem[],
  },

  skills: {
    heading: 'Foundations in Progress',
    subheading:
      'Every expert started at line one. Here are the programming languages, live Python exercises, and AI concepts I am actively learning right now—honestly represented without inflated percentages.',
    items: [
      {
        id: 'python',
        name: 'Python',
        status: 'Currently Learning',
        tagline: 'Readable syntax, algorithmic thinking, and foundational scripting for future AI work.',
        focusAreas: [
          'Variables, data types, and control structures',
          'Functions, loops, and modular problem solving',
          'Lists, dictionaries, and file-handling basics',
        ],
        codeLanguage: 'python',
        sampleCode: `def greet_builder(name: str) -> str:\n    return f"Keep building, {name}."\n\nfor step in ["Python", "Java", "AI Basics"]:\n    print(f"Learning {step} — {greet_builder('Vignesh')}")`,
        sampleOutput: `Learning Python — Keep building, Vignesh.\nLearning Java — Keep building, Vignesh.\nLearning AI Basics — Keep building, Vignesh.`,
        accentHex: '#FF557F',
      },
      {
        id: 'java',
        name: 'Java',
        status: 'Currently Learning',
        tagline: 'Strong typing, structured logic, and object-oriented fundamentals.',
        focusAreas: [
          'Classes, objects, and core OOP principles',
          'Static typing, methods, and clean control flow',
          'Console input/output and foundational algorithms',
        ],
        codeLanguage: 'java',
        sampleCode: `public class Journey {\n    public static void main(String[] args) {\n        String focus = "Intermediate 2nd Year · MPC";\n        System.out.println(focus + " -> Future Developer");\n    }\n}`,
        sampleOutput: `Intermediate 2nd Year · MPC -> Future Developer`,
        accentHex: '#9272FF',
      },
    ] satisfies SkillItem[],
    upcomingTopics: ['HTML & CSS', 'JavaScript & TypeScript', 'Git & GitHub', 'Data Structures', 'Python AI Libraries'],
    learningTopics: [
      {
        id: 'topic-py-syntax',
        title: 'Python Variables, Loops & Functions',
        track: 'Python',
        stage: 'Done',
        note: 'Core syntax, conditionals, loops, and reusable helper functions.',
      },
      {
        id: 'topic-mpc-math',
        title: 'MPC Trigonometry, Kinematics & Vectors',
        track: 'MPC & CS',
        stage: 'Done',
        note: 'Quantitative reasoning applied directly to physics and geometry code.',
      },
      {
        id: 'topic-py-ds',
        title: 'Lists, Dictionaries & Problem Solving',
        track: 'Python',
        stage: 'Learning',
        note: 'Structuring beginner algorithms and clean text-processing scripts.',
      },
      {
        id: 'topic-java-oop',
        title: 'Java Classes, Methods & OOP Basics',
        track: 'Java',
        stage: 'Learning',
        note: 'Practising static typing, constructors, and modular class design.',
      },
      {
        id: 'topic-prompts',
        title: 'Prompt Engineering & LLM Mechanics',
        track: 'AI & Web',
        stage: 'Learning',
        note: 'Understanding system instructions, context windows, and verification.',
      },
      {
        id: 'topic-git',
        title: 'Git Workflows & First GitHub Repos',
        track: 'AI & Web',
        stage: 'Next',
        note: 'Publishing clean starter Python and Java repositories openly.',
      },
      {
        id: 'topic-dsa',
        title: 'Core Data Structures & Algorithms',
        track: 'MPC & CS',
        stage: 'Next',
        note: 'Stacks, queues, recursion, and asymptotic complexity.',
      },
      {
        id: 'topic-py-ai',
        title: 'Python API Clients & AI Study Tools',
        track: 'AI & Web',
        stage: 'Next',
        note: 'Connecting Python logic to server-side AI workflows.',
      },
    ] satisfies LearningTopic[],
    pythonSnippets: [
      {
        id: 'mpc-projectile',
        title: 'MPC Projectile Math',
        tag: 'Physics + Python',
        code: `import math

def projectile_metrics(velocity_ms: float, angle_deg: float, g: float = 9.81):
    theta = math.radians(angle_deg)
    max_height = (velocity_ms ** 2 * (math.sin(theta) ** 2)) / (2 * g)
    flight_time = (2 * velocity_ms * math.sin(theta)) / g
    range_m = (velocity_ms ** 2 * math.sin(2 * theta)) / g
    return max_height, flight_time, range_m

v, angle = 24.0, 45.0
h, t, r = projectile_metrics(v, angle)
print(f"Launch: {v} m/s at {angle} deg")
print(f"Max Height: {h:.2f} m | Flight Time: {t:.2f} s | Range: {r:.2f} m")`,
      },
      {
        id: 'fibonacci',
        title: 'Fibonacci Sequence',
        tag: 'Algorithms',
        code: `def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

terms = fibonacci(10)
print("First 10 Fibonacci numbers:", terms)`,
      },
      {
        id: 'primes',
        title: 'Prime Sieve Check',
        tag: 'Number Theory',
        code: `def is_prime(num: int) -> bool:
    if num < 2:
        return False
    for d in range(2, int(num ** 0.5) + 1):
        if num % d == 0:
            return False
    return True

primes = [n for n in range(1, 50) if is_prime(n)]
print("Primes below 50:", primes)`,
      },
    ] satisfies PythonPlaygroundSnippet[],
  },

  aiInnovation: {
    heading: 'Artificial Intelligence & Innovation',
    subheading:
      'My journey into Artificial Intelligence—combining honest curiosity, modern AI tools, foundational concepts I am studying, and future AI applications I plan to build.',
    vision:
      'My goal is to bridge strong mathematical reasoning from MPC and clean Python engineering with modern Generative AI—building transparent, practical tools that help students and developers think and create faster.',
    demonstratedVsLearning: {
      demonstrated: [
        'Analytical and quantitative problem solving from Intermediate MPC (Mathematics, Physics, Chemistry)',
        'Foundational syntax practice in Python and Java (variables, loops, functions, basic OOP)',
        'Using conversational AI tools responsibly for study breakdowns and structured inquiry',
        'Shipping and configuring this responsive personal portfolio architecture',
      ],
      learning: [
        'Generative AI architectures, Large Language Models (LLMs), and token/context mechanics',
        'Structured prompt engineering, system prompting, and evaluation habits',
        'Machine learning fundamentals (linear algebra intuition, training concepts, model evaluation)',
        'Python-based AI development, API integration, chatbots, and automated workflows',
      ],
    },
    categories: ['All', 'Currently Using', 'Learning', 'Interested in Exploring'] as const,
    tools: [
      {
        id: 'chatgpt',
        name: 'ChatGPT',
        category: 'Currently Using',
        role: 'Concept Breakdown & Study Aid',
        summary: 'Helps me break down Python loops, Java syntax, and MPC problem steps when studying.',
        learningFocus: 'Asking clear technical questions and verifying explanations step by step.',
        url: 'https://chatgpt.com/',
        brandColor: '#10A37F',
      },
      {
        id: 'gemini',
        name: 'Gemini',
        category: 'Currently Using',
        role: 'Research & Idea Structuring',
        summary: 'Used to brainstorm learning roadmaps, compare programming concepts, and structure ideas.',
        learningFocus: 'Exploring how multimodal AI supports study workflows and software design.',
        url: 'https://gemini.google.com/',
        brandColor: '#4285F4',
      },
      {
        id: 'perplexity',
        name: 'Perplexity',
        category: 'Currently Using',
        role: 'Source-Grounded Technical Search',
        summary: 'Useful for quickly looking up official documentation and trustworthy programming references.',
        learningFocus: 'Tracing concepts back to primary docs rather than relying on unverified answers.',
        url: 'https://www.perplexity.ai/',
        brandColor: '#20B8CD',
      },
      {
        id: 'claude',
        name: 'Claude',
        category: 'Currently Using',
        role: 'Code Walkthroughs & Clarity',
        summary: 'Using structured reasoning prompts to walk through Python and Java code behaviour step by step.',
        learningFocus: 'Reviewing logic edge cases and writing cleaner beginner code.',
        url: 'https://claude.ai/',
        brandColor: '#D97757',
      },
      {
        id: 'github-copilot',
        name: 'GitHub Copilot',
        category: 'Learning',
        role: 'Editor Code Suggestions',
        summary: 'Learning how inline editor assistance works while making sure I understand every line written.',
        learningFocus: 'Reading suggested syntax critically before accepting anything in practice files.',
        url: 'https://github.com/features/copilot',
        brandColor: '#238636',
      },
      {
        id: 'cursor',
        name: 'Cursor',
        category: 'Learning',
        role: 'AI-Native Code Editor',
        summary: 'Exploring how modern AI-assisted code editors organize multi-file projects and explanations.',
        learningFocus: 'Navigating project structure and learning how files connect together.',
        url: 'https://www.cursor.com/',
        brandColor: '#A1A1AA',
      },
      {
        id: 'lovable',
        name: 'Lovable',
        category: 'Interested in Exploring',
        role: 'Full-Stack App Prototyping',
        summary: 'On my list to explore once I start turning starter app ideas into interactive web prototypes.',
        learningFocus: 'Understanding how UI layouts connect with backend data.',
        url: 'https://lovable.dev/',
        brandColor: '#FF5E7E',
      },
      {
        id: 'bolt',
        name: 'Bolt.new',
        category: 'Interested in Exploring',
        role: 'Browser-Based Web Sandbox',
        summary: 'Interested in testing quick web experiments directly in the browser without complex setup.',
        learningFocus: 'Observing how modern frontend frameworks bundle and run live.',
        url: 'https://bolt.new/',
        brandColor: '#14D387',
      },
      {
        id: 'v0',
        name: 'v0',
        category: 'Interested in Exploring',
        role: 'UI Component Generation',
        summary: 'Interested in seeing how responsive Tailwind and React interface components are structured.',
        learningFocus: 'Studying clean layout patterns and component composition.',
        url: 'https://v0.dev/',
        brandColor: '#F5F1F7',
      },
    ] satisfies AIToolItem[],
    concepts: [
      {
        id: 'gen-ai',
        title: 'Generative AI',
        status: 'Currently Learning',
        summary: 'Understanding how generative models synthesize text, code, and structured outputs from learned patterns.',
        keyFocus: ['Text & Code Generation', 'Context Windows', 'Responsible Verification'],
      },
      {
        id: 'llms',
        title: 'Large Language Models (LLMs)',
        status: 'Currently Learning',
        summary: 'Studying how transformer-based models tokenize text, reason over prompts, and integrate via APIs.',
        keyFocus: ['Tokenization Basics', 'System vs User Prompts', 'API Request Flow'],
      },
      {
        id: 'prompt-eng',
        title: 'Prompt Engineering',
        status: 'Currently Learning',
        summary: 'Practising clear constraints, examples, and step-by-step instructions for accurate technical assistance.',
        keyFocus: ['Few-Shot Examples', 'Structured Formats', 'Iterative Refinement'],
      },
      {
        id: 'ai-automation',
        title: 'AI Automation',
        status: 'Exploring Concept',
        summary: 'Exploring how scripts and AI APIs can automate repetitive study summaries and note organization.',
        keyFocus: ['Python Scripting Triggers', 'Task Pipelines', 'Human-in-the-Loop'],
      },
      {
        id: 'ml-fundamentals',
        title: 'Machine Learning Fundamentals',
        status: 'Exploring Concept',
        summary: 'Connecting MPC math concepts (vectors, probability, calculus intuition) to how models learn from data.',
        keyFocus: ['Supervised Learning Ideas', 'Features & Labels', 'Math Foundations'],
      },
      {
        id: 'python-ai',
        title: 'Python-Based AI Development',
        status: 'Currently Learning',
        summary: 'Building core Python fluency first so I can transition smoothly into AI SDKs, JSON handling, and data tools.',
        keyFocus: ['Clean Python Functions', 'Working with APIs', 'Environment Variables'],
      },
      {
        id: 'ai-chatbots',
        title: 'AI Chatbots',
        status: 'Exploring Concept',
        summary: 'Designing conversational flows with clear boundaries, conversation history, and helpful system instructions.',
        keyFocus: ['Turn-Based Context', 'Fallback Handling', 'Topic Guardrails'],
      },
      {
        id: 'ai-apps',
        title: 'AI-Powered Applications',
        status: 'Exploring Concept',
        summary: 'Learning how clean web interfaces connect securely to server-side AI endpoints without exposing API keys.',
        keyFocus: ['Backend API Proxy', 'Streaming UX', 'Practical Use Cases'],
      },
    ] satisfies AIConceptItem[],
    plannedProjects: [
      {
        id: 'personal-ai-assistant',
        title: 'Personal AI Assistant',
        status: 'Coming Soon',
        category: 'Assistant Architecture',
        summary: 'A focused command-and-web assistant designed to organize daily coding goals, tasks, and quick developer reminders.',
        plannedStack: ['Python', 'LLM API', 'Web Interface'],
        goals: ['Daily study planner integration', 'Clean conversational interface', 'Server-side API key protection'],
      },
      {
        id: 'ai-study-assistant',
        title: 'AI Study Assistant',
        status: 'Coming Soon',
        category: 'Education & MPC',
        summary: 'An MPC & programming study helper that breaks down Mathematics, Physics, and Python/Java questions step-by-step.',
        plannedStack: ['Python', 'Prompt Templates', 'Quiz Generator'],
        goals: ['Step-by-step concept hints', 'Formula & syntax flashcards', 'Self-test practice prompts'],
      },
      {
        id: 'ai-chatbot',
        title: 'AI Chatbot',
        status: 'Coming Soon',
        category: 'Conversational AI',
        summary: 'A domain-focused conversational bot built to practise multi-turn context management and safe input/output handling.',
        plannedStack: ['Python / TypeScript', 'Structured Prompts', 'REST API'],
        goals: ['Multi-turn context memory', 'Clear topic boundaries', 'Honest fallback responses'],
      },
      {
        id: 'document-summarizer',
        title: 'Document Summarizer',
        status: 'Coming Soon',
        category: 'Text Processing',
        summary: 'A utility to condense long study notes or technical articles into clean bullet summaries and key takeaways.',
        plannedStack: ['Python', 'Text Chunking', 'Markdown Export'],
        goals: ['Readable key-point extraction', 'Clean section breakdown', 'Exportable study notes'],
      },
      {
        id: 'productivity-assistant',
        title: 'Productivity Assistant',
        status: 'Coming Soon',
        category: 'Workflow Automation',
        summary: 'A lightweight workflow tool pairing Python scripts with AI prioritization to plan study blocks and coding practice.',
        plannedStack: ['Python', 'Automation Logic', 'Task Structuring'],
        goals: ['Structured daily checklists', 'Focus session summaries', 'Simple CLI or web dashboard'],
      },
    ] satisfies PlannedAIProject[],
  },

  projects: {
    heading: 'Starter Project Ideas',
    subheading:
      'I have not published independent projects yet. Below is my live GitHub feed alongside the first starter blueprints I am planning as I grow in Python, Java, and AI.',
    items: [
      {
        id: 'python-playground',
        title: 'Python Playground',
        stageLabel: 'Starter Concept · Coming Soon',
        summary:
          'A curated collection of beginner-to-intermediate Python scripts, logic puzzles, and command-line mini-utilities built while practising core programming concepts.',
        plannedScope: [
          'Number & pattern logic exercises from MPC math concepts',
          'Interactive command-line calculator & unit converter',
          'Clean modular functions with documented test cases',
        ],
        technologies: ['Python', 'CLI', 'Problem Solving'],
        visualTheme: 'python',
        liveUrl: null,
        githubUrl: null,
      },
      {
        id: 'java-fundamentals',
        title: 'Java Fundamentals',
        stageLabel: 'Starter Concept · Coming Soon',
        summary:
          'Structured Java practice programs focused on mastering classes, methods, conditionals, and object-oriented problem solving.',
        plannedScope: [
          'Object-oriented student & task management console models',
          'Array and string manipulation practice exercises',
          'Readable Java code structure with clear method design',
        ],
        technologies: ['Java', 'OOP Concepts', 'Algorithms'],
        visualTheme: 'java',
        liveUrl: null,
        githubUrl: null,
      },
      {
        id: 'personal-portfolio-website',
        title: 'Personal Portfolio Website',
        stageLabel: 'Starter Concept · Coming Soon',
        summary:
          'My personal digital identity at vigneshnalla.com—designed to document my educational path, programming skills, AI journey, and upcoming software projects.',
        plannedScope: [
          'Centralized configuration for effortless updates',
          'Scroll-driven portrait disintegration & lazy Three.js hero stage',
          'Direct contact gateway and live cached GitHub integration',
        ],
        technologies: ['React', 'TypeScript', 'Tailwind CSS'],
        visualTheme: 'portfolio',
        liveUrl: null,
        githubUrl: null,
      },
    ] satisfies ProjectItem[],
  },

  contact: {
    heading: "Have an Idea? Let's Connect.",
    subheading:
      'Whether you want to talk about Python, Java, AI learning projects, or future software collaborations, I would be glad to hear from you.',
  },
} as const;
