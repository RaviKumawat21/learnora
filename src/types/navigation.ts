import type { LucideIcon } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  to: string;
  icon: LucideIcon;
  description: string;
  mobilePrimary?: boolean;
}
