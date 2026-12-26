import type { DomainItem, UserProfile } from '../types';

export interface ChannelItem {
  id: string;
  title: string;
}

export const initialChannels: ChannelItem[] = [
  { id: 'general', title: '# General' },
  { id: 'doubt', title: '? Doubts' },
  { id: 'work_job', title: '◦ Work & Jobs' }
];

export const domains: DomainItem[] = [
  {
    id: 'tech',
    name: 'Tech',
    iconType: 'tech',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Welcome to the Tech Community",
      author: "Alex Rivers",
      role: "Senior Developer",
      descriptionTop: "Explore the latest discussions on software architecture, frontend frameworks, and cloud systems.",
      descriptionBottom: "Join code reviews, share open-source tools, and learn from fellow engineers worldwide.",
      curveColor: "#8cb6fc"
    }
  },
  {
    id: 'marketing',
    name: 'Marketing',
    iconType: 'marketing',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Marketing Strategies & Campaigns",
      author: "Sarah Jenkins",
      role: "Brand Strategist",
      descriptionTop: "Deep dive into performance marketing, SEO, conversion rate optimization, and paid ad copy.",
      descriptionBottom: "Discover high-growth playbooks, brand storytelling, and analytics tracking.",
      curveColor: "#38bdf8"
    }
  },
  {
    id: 'social_media',
    name: 'Social Media',
    iconType: 'social',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Social Media Growth & Trends 2026",
      author: "Elena Rostova",
      role: "Growth Marketer",
      descriptionTop: "Analyzing high-converting content strategies, algorithm updates, and audience engagement tactics.",
      descriptionBottom: "Discuss organic community building, viral video hooks, and multi-platform distribution.",
      curveColor: "#70a1ff"
    }
  },
  {
    id: 'design',
    name: 'Design',
    iconType: 'design',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Welcome to the Design Community",
      author: "Jordan Vance",
      role: "Product Designer",
      descriptionTop: "Mastering micro-interactions, dark mode color science, and component design systems.",
      descriptionBottom: "Share Figma prototypes, critique visual layouts, and refine user experience patterns.",
      curveColor: "#3b82f6"
    }
  },
  {
    id: 'food',
    name: 'Food',
    iconType: 'food',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Artisanal Culinary & Food Culture",
      author: "Chef Marcus",
      role: "Culinary Artist",
      descriptionTop: "Exploring farm-to-table recipes, specialty coffee roast profiles, and global street food.",
      descriptionBottom: "Share kitchen techniques, restaurant reviews, and seasonal menu inspirations.",
      curveColor: "#60a5fa"
    }
  },
  {
    id: 'ai',
    name: 'Artificial Intelligence',
    iconType: 'ai',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "AI Breakthroughs & Autonomous Agents",
      author: "Dr. Elena Vance",
      role: "AI Research Scientist",
      descriptionTop: "Discussing LLM architectures, agentic coding workflows, and neural synthesis.",
      descriptionBottom: "Collaborate on foundational model fine-tuning, benchmark evals, and robotics.",
      curveColor: "#6366f1"
    }
  },
  {
    id: 'ml',
    name: 'Machine Learning',
    iconType: 'ml',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "ML Engineering & Data Science",
      author: "Siddharth Rao",
      role: "Lead ML Engineer",
      descriptionTop: "Practical pipelines, feature stores, and vector database retrieval architectures.",
      descriptionBottom: "Share Kaggle approaches, PyTorch tricks, and real-world deployment tips.",
      curveColor: "#8b5cf6"
    }
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    iconType: 'cybersecurity',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "InfoSec, Threat Intel & AppSec",
      author: "Maya Lin",
      role: "Security Researcher",
      descriptionTop: "Zero-day analysis, vulnerability disclosures, and cloud perimeter defense.",
      descriptionBottom: "CTF challenges, cryptography deep dives, and DevSecOps tooling.",
      curveColor: "#ef4444"
    }
  },
  {
    id: 'finance',
    name: 'Finance',
    iconType: 'finance',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Global Markets & Financial Engineering",
      author: "Vikram Malhotra",
      role: "Quantitative Analyst",
      descriptionTop: "Algorithmic trading systems, risk management models, and venture capital trends.",
      descriptionBottom: "Discuss macroeconomic signals, decentralized ledger infrastructure, and valuation.",
      curveColor: "#10b981"
    }
  },
  {
    id: 'business',
    name: 'Business',
    iconType: 'business',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Entrepreneurship & Venture Strategy",
      author: "Claire Sterling",
      role: "Founder & Investor",
      descriptionTop: "Scaling from zero-to-one, building defensible moats, and operational excellence.",
      descriptionBottom: "Pitch deck reviews, founder AMA sessions, and unit economics discussions.",
      curveColor: "#f59e0b"
    }
  },
  {
    id: 'education',
    name: 'Education',
    iconType: 'education',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Higher Ed, Academics & Skill Acquisition",
      author: "Prof. Kenneth Cole",
      role: "Dean of Academic Research",
      descriptionTop: "Pedagogical innovations, academic milestones, and collaborative learning.",
      descriptionBottom: "Share study guides, research grant opportunities, and peer review circles.",
      curveColor: "#0ea5e9"
    }
  },
  {
    id: 'research',
    name: 'Research',
    iconType: 'research',
    channels: [
      { id: 'general', title: '# General' },
      { id: 'doubt', title: '? Doubts' },
      { id: 'work_job', title: '◦ Work & Jobs' }
    ],
    feed: {
      title: "Frontier Science & Interdisciplinary Studies",
      author: "Dr. Aris Thorne",
      role: "Fellow, SINC Institute",
      descriptionTop: "Preprint discussions, experimental protocols, and reproducible science.",
      descriptionBottom: "Peer feedback, grant applications, and cross-domain collaborations.",
      curveColor: "#ec4899"
    }
  }
];

export { FEED_CATEGORIES, getCategoryMatchValues } from '@sinc/shared';

