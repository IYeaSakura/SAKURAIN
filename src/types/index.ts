// Theme Types
export interface ThemeConfig {
  colors: {
    primary: string;
    primaryHover: string;
    surface: string;
    background: string;
    text: string;
    textMuted: string;
    textSubtle: string;
    accent: string;
    border: string;
    borderHover: string;
    success: string;
    warning: string;
  };
  typography: {
    fontFamily: string;
    heroSize: string;
    h1: string;
    h2: string;
    h3: string;
    body: string;
    small: string;
    lineHeightTight: number;
    lineHeightNormal: number;
  };
  spacing: {
    section: string;
    container: string;
    gridGap: string;
    cardPadding: string;
  };
  animation: {
    duration: {
      fast: number;
      normal: number;
      slow: number;
      stagger: number;
    };
    easing: {
      smooth: number[];
      bounce: number[];
      spring: { stiffness: number; damping: number };
    };
    parallax: {
      backgroundSpeed: number;
      contentSpeed: number;
      floatSpeed: number;
    };
  };
  effects: {
    glassBg: string;
    glassBlur: string;
    shadowSm: string;
    shadowMd: string;
    shadowLg: string;
    shadowHover: string;
  };
}

// Site Types
export interface TeamInfo {
  name: string;
  slogan: string;
  description: string;
  founded: string;
  location: string;
  email: string;
  social: {
    github: string;
    telegram?: string;
    wechat?: string;
  };
}

export interface SEOConfig {
  title: string;
  description: string;
  keywords: string[];
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterSection {
  title: string;
  items: FooterLink[];
}

export interface FooterConfig {
  copyright: string;
  icp: string;
  links: FooterSection[];
}

export interface SiteConfig {
  team: TeamInfo;
  seo: SEOConfig;
  footer: FooterConfig;
}

// Hero Types
export interface HeroFeature {
  icon: string;
  title: string;
  desc: string;
}

export interface CTA {
  text: string;
  link: string;
  style: 'primary' | 'secondary';
}

export interface HeroContent {
  greeting: string;
  title: string;
  subtitle: string;
  backgroundEffect: 'fluid' | 'mesh' | 'particles';
  cta: CTA[];
  tagline: string;
  features?: HeroFeature[];
}

// Stats Types
export interface StatItem {
  value: number;
  suffix: string;
  label: string;
}

export interface StatsConfig {
  stats: StatItem[];
}

// Services Types
export interface ServiceDetailItem {
  name: string;
  desc: string;
  price: string;
}

export interface ServiceDetailSection {
  title: string;
  items: ServiceDetailItem[];
  totalPrice?: string;
  performance?: string;
  note?: string;
}

export interface ServiceDetailModal {
  title: string;
  sections: ServiceDetailSection[];
}

export interface Service {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  color: string;
  size: 'large' | 'medium' | 'small';
  priceRange: string;
  delivery: string;
  features: string[];
  techStack: string[];
  caseIds: string[];
  popular?: boolean;
  detailModal?: ServiceDetailModal;
}

export interface ServicesConfig {
  services: Service[];
}

// Tech Stack Types
export interface TechItem {
  name: string;
  proficiency: number;
  icon: string;
}

export interface TechCategory {
  name: string;
  items: TechItem[];
}

export interface TechStackConfig {
  categories: TechCategory[];
}

// Pricing Types
export interface PricingItem {
  name: string;
  price: number;
  priceType: 'fixed' | 'range' | 'negotiable';
  specs: string[];
  technicalParams: Record<string, string>;
  negotiable: boolean;
  popular?: boolean;
}

export interface PricingCategory {
  id: string;
  name: string;
  description: string;
  items: PricingItem[];
}

export interface PricingConfig {
  categories: PricingCategory[];
  disclaimer: string;
}

// Process Types
export interface ProcessStep {
  id: number;
  title: string;
  description: string;
  icon: string;
  details: string[];
}

export interface ProcessConfig {
  steps: ProcessStep[];
}

// Cases Types
export interface Case {
  id: string;
  title: string;
  techStack: string[];
  description: string;
  result: string;
  image?: string;
  demo?: boolean;
}

export interface CasesConfig {
  cases: Case[];
}

// Navigation Types
export interface NavLink {
  label: string;
  href: string;
  icon?: string;
}

export interface SocialLink {
  platform: string;
  url: string;
  icon: string;
}

export interface NavigationConfig {
  links: NavLink[];
  cta: {
    label: string;
    href: string;
  };
  social: SocialLink[];
}

// Data types inlined into site-data.json
export interface TechEvolutionData {
  title: string;
  subtitle: string;
  description: string;
  periods: string[];
  categories: {
    key: string;
    label: string;
    color: string;
    description?: string;
  }[];
  data: Record<string, number | string>[];
  milestones: {
    period: string;
    label: string;
    color: string;
  }[];
  tooltips: Record<string, Record<string, {
    main: string[];
    learning: string[];
  }>>;
}

export interface TimelineData {
  title: string;
  subtitle: string;
  events: {
    year: string;
    title: string;
    description: string;
    icon: string;
    color: string;
    achievements?: string[];
    isFuture?: boolean;
  }[];
}

export interface StatsChartsData {
  title: string;
  subtitle: string;
  stats: {
    title: string;
    value: number;
    unit: string;
    color: string;
    description: string;
    trend: string;
  }[];
  charts: {
    title: string;
    type: 'pie' | 'bar' | 'radar' | 'heatmap';
    data: { label: string; value: number; color?: string }[];
  }[];
}

// Unified Site Data Types (from site-data.json)
export interface SiteData {
  meta: {
    title: string;
    description: string;
    keywords: string[];
  };
  navigation: {
    logo: string;
    links: NavLink[];
    cta?: {
      label: string;
      href: string;
    };
  };
  techStack: {
    title: string;
    subtitle: string;
    categories: {
      name: string;
      icon: string;
      skills: {
        name: string;
        level: number;
      }[];
    }[];
  };
  siteStack?: {
    name: string;
    level: number;
  }[];
  contact: {
    title: string;
    subtitle: string;
    email: string;
    responseTime: string;
    social: SocialLink[];
  };
  footer: {
    copyright: string;
    links: NavLink[];
  };
}

// Moments gallery data (content/data/moments.json)
export interface MomentImage {
  id: string;
  src: string;
}

export interface LocalizedString {
  zh: string;
  en: string;
}

export interface MomentEntry {
  id: string;
  caption: LocalizedString;
  /** 原文：思源里的正文，不再按语言切 */
  text?: string;
  date: string;
  photos: MomentImage[];
}

export interface MomentData {
  title: string;
  description: string;
  /** 英文标题；旧缓存没有这个字段，取不到时前端回落到 i18n 文案 */
  titleEn?: string;
  descriptionEn?: string;
  entries: MomentEntry[];
}
