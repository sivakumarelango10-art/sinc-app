import React from 'react';
import {
  Code2, Megaphone, Share2, PenTool, Coffee, Sparkles, BrainCircuit, ShieldCheck,
  LineChart, Briefcase, GraduationCap, FlaskConical, LayoutGrid, type LucideIcon,
} from 'lucide-react';
import type { DomainIcon } from '@sinc/shared';

/** One icon per SINC domain, shared by the domain list, search and the command palette. */
const GLYPHS: Record<DomainIcon, LucideIcon> = {
  tech: Code2,
  marketing: Megaphone,
  social: Share2,
  design: PenTool,
  food: Coffee,
  ai: Sparkles,
  ml: BrainCircuit,
  cybersecurity: ShieldCheck,
  finance: LineChart,
  business: Briefcase,
  education: GraduationCap,
  research: FlaskConical,
  all: LayoutGrid,
};

export function domainGlyph(iconType?: string | null): LucideIcon {
  return GLYPHS[(iconType as DomainIcon) || 'all'] || LayoutGrid;
}

export default function DomainGlyph({ iconType, size = 20, className }: { iconType?: string | null; size?: number; className?: string }) {
  // createElement with the looked-up icon: the icon components are module-level constants,
  // so nothing is created during render.
  return React.createElement(domainGlyph(iconType), { size, className, 'aria-hidden': true });
}
