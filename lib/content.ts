// All site copy lives here — edit this file to update the portfolio.

export const profile = {
  name: "Mishkath",
  fullName: "Mishkath B K",
  role: "Full Stack Developer",
  location: "Dubai, UAE",
  email: "mishkathbk@gmail.com",
  phone: "+971 52 131 1900",
  phoneHref: "+971521311900",
  linkedin: "https://www.linkedin.com/in/mishkathbk",
  github: "https://github.com/mishkathbk",
  tagline:
    "Full stack developer building ERP platforms, e-commerce and fast, animated web apps with React, Next.js and NestJS.",
  about:
    "I've spent 3.8+ years shipping web products for clients across the UAE, UK, Singapore and India. Today I own the frontend of a multi-tenant ERP end to end and build its NestJS services — from database schema to the last pixel of the dashboard. I care about speed, reliability, and interfaces that feel good to use.",
};

export const stats = [
  { value: "3.8+", label: "years shipping production web apps" },
  { value: "10+", label: "ERP modules owned end to end" },
  { value: "5+", label: "client businesses on the ERP I build" },
  { value: "4", label: "client countries — UAE, UK, Singapore, India" },
];

export type Project = {
  slug: string;
  title: string;
  client?: string;
  year?: string;
  summary: string;
  points: string[];
  stack: string[];
  href?: string;
  cover: "erp" | "cms" | "gold" | "map" | "brew";
  /** optional real thumbnail in /public/projects — used instead of the illustrated cover */
  image?: string;
  featured?: boolean;
};

export const projects: Project[] = [
  {
    slug: "accore-erp",
    title: "Accore ERP",
    client: "Accorelab IT Solutions · Dubai",
    year: "2025 — now",
    summary:
      "A multi-tenant ERP platform sold to 5+ businesses — sales, purchase, inventory, finance, HR and workflow in one system.",
    points: [
      "Built the entire frontend from scratch across 10+ modules in React and TypeScript",
      "NestJS services for HR (attendance, payroll, payslips, leave) and the e-commerce module",
      "15+ finance features and inventory tooling covering 5,000+ SKUs",
      "Role-based access for system admins, super admins and company users",
    ],
    stack: ["React", "TypeScript", "NestJS", "PostgreSQL", "Docker", "GitLab CI/CD"],
    cover: "erp",
    image: "/projects/accore-erp.webp",
    featured: true,
  },
  {
    slug: "inspiratia",
    title: "Inspiratia CMS Platform",
    client: "UK client",
    summary:
      "A content management system and company website for a UK client, rebuilt on a modern Next.js architecture.",
    points: [
      "Zustand state and a REST API in Next.js cut content update time by 40%",
      "Lexical rich-text editor; modernised legacy architecture for 35% better performance",
    ],
    stack: ["Next.js 16", "Zustand", "Lexical", "REST APIs"],
    href: "https://inspiratia.com/",
    cover: "cms",
    image: "/projects/inspiratia.webp",
  },
  {
    slug: "golden-ash",
    title: "Golden Ash",
    summary:
      "A fully responsive, animation-rich brand website with API integration that keeps visitors exploring longer.",
    points: ["Interactive Framer Motion animations", "Consistent performance across every device"],
    stack: ["Next.js", "Framer Motion", "Shadcn", "Headless UI"],
    href: "https://goldenash.net/",
    cover: "gold",
    image: "/projects/golden-ash.webp",
  },
  {
    slug: "noida-map",
    title: "Noida Natural Asset Map",
    summary:
      "An interactive map for exploring Noida's biodiversity — flora, fauna, landmarks and terrain.",
    points: ["Map-based navigation with soundscapes", "Animated species and landmark stories"],
    stack: ["Next.js", "Fluid Tailwind", "Framer Motion"],
    href: "https://noidamap.ubnhb.in/",
    cover: "map",
    image: "/projects/noida-map.webp",
  },
  {
    slug: "monksbrew",
    title: "Monksbrew Club",
    client: "Singapore client",
    summary:
      "An e-commerce store with secure checkout, accounts and playful Lottie animations.",
    points: ["Stripe payments and NextAuth authentication", "Smooth, animated shopping flow"],
    stack: ["Next.js", "NextAuth", "Stripe", "Framer Motion"],
    href: "https://www.monksbrew.club/",
    cover: "brew",
    image: "/projects/monksbrew.webp",
  },
];

/** The narrative beats, in the order they appear while scrolling. */
export const story = {
  statement:
    "3.8 years of turning messy business processes into software that people actually enjoy using.",
  statementNote: "yes, even the ERP. especially the ERP.",
  journeyIntro: "Every developer has an origin story. Mine starts with a MERN tutorial and ends up in Dubai.",
  workIntro: "Real products, real clients, real deadlines. Scroll and they'll come to you.",
  closing: ["So… what are we", "building next?"], // text above / below the smile strip
};

export const experience = [
  {
    role: "Software Developer (Full Stack)",
    company: "Accorelab IT Solutions",
    place: "Dubai, UAE",
    period: "May 2025 — Present",
    year: "2025",
    chapter: "Moved to Dubai. Took the whole ERP.",
    note: "10+ modules later…",
    points: [
      "Own the ERP frontend end to end; build NestJS backend services for HR and e-commerce",
      "Dashboards that cut business process time by 30%; API and query work that improved performance by 40%",
      "Mentor junior developers and run client demos with international stakeholders",
    ],
  },
  {
    role: "Frontend Developer",
    company: "Urbanhub Innovations",
    place: "Kerala, India",
    period: "May 2023 — Apr 2025",
    year: "2023",
    chapter: "Shipped for clients on three continents.",
    note: "UK · Singapore · India",
    points: [
      "High-traffic Next.js, React and Nuxt apps for UK, Singapore and India clients",
      "Stripe, NextAuth and i18n integrations; Framer Motion, GSAP and Three.js animation",
      "Deployed production apps on Vercel and mentored juniors on React and Next.js",
    ],
  },
  {
    role: "Full Stack Developer (Intern)",
    company: "Vectorux Technolabs",
    place: "Kerala, India",
    period: "Mar 2023 — May 2023",
    year: "2023",
    chapter: "My first real codebase.",
    note: "first PR jitters",
    points: ["MERN stack internship — built UI components and e-commerce CRUD APIs"],
  },
];

export const skills = [
  { group: "Frontend", items: ["React", "Next.js", "TypeScript", "Nuxt / Vue", "Tailwind CSS", "Shadcn"] },
  { group: "Backend", items: ["Node.js", "NestJS", "Express", "REST APIs", "Prisma", "Stripe", "Auth.js"] },
  { group: "Data", items: ["PostgreSQL", "MongoDB", "Zustand", "TanStack Query", "Zod"] },
  { group: "Motion & 3D", items: ["Framer Motion", "GSAP", "Three.js", "Lottie"] },
  { group: "Delivery", items: ["Docker", "GitLab CI/CD", "Vercel", "Agile / Scrum", "Unit testing"] },
];

export const marquee = [
  "React", "Next.js", "TypeScript", "NestJS", "PostgreSQL", "Node.js", "Three.js",
  "Framer Motion", "Docker", "Prisma", "Stripe", "Tailwind CSS", "MongoDB", "GSAP",
];
