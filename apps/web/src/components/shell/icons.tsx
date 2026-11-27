import {
  CalendarDays, ChartNoAxesColumn, CircleCheckBig, CreditCard, Images, LayoutDashboard,
  Megaphone, Palette, Plug, Send, Settings, Sparkles, Users, type LucideIcon,
} from 'lucide-react';
import type { IconName } from '@/lib/navigation';

export const NAV_ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  planner: CalendarDays,
  ai: Sparkles,
  brand: Palette,
  media: Images,
  campaigns: Megaphone,
  publishing: Send,
  approvals: CircleCheckBig,
  social: Plug,
  analytics: ChartNoAxesColumn,
  team: Users,
  settings: Settings,
  billing: CreditCard,
};
