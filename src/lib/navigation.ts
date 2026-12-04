export type PillarNavItem = {
  href: string;
  label: string;
  shortLabel: string;
  priority?: number;
  iconKey:
    | "today"
    | "faith"
    | "academics"
    | "train"
    | "fuel"
    | "growth"
    | "coding"
    | "analytics"
    | "settings";
};

export const DESKTOP_NAV_ITEMS: PillarNavItem[] = [
  { href: "/", label: "Today", shortLabel: "Today", iconKey: "today" },
  { href: "/faith", label: "Faith & Prayer", shortLabel: "Faith", priority: 1, iconKey: "faith" },
  { href: "/academics", label: "Grade 12 Academics", shortLabel: "Study", priority: 2, iconKey: "academics" },
  { href: "/train", label: "Sports & Training", shortLabel: "Train", priority: 3, iconKey: "train" },
  { href: "/fuel", label: "Food & Nutrition", shortLabel: "Fuel", priority: 4, iconKey: "fuel" },
  { href: "/growth", label: "Personal Growth", shortLabel: "Books", priority: 5, iconKey: "growth" },
  { href: "/coding", label: "Coding & Tech", shortLabel: "Code", priority: 6, iconKey: "coding" },
  { href: "/analytics", label: "Analytics", shortLabel: "Stats", iconKey: "analytics" },
  { href: "/settings", label: "Settings", shortLabel: "Settings", iconKey: "settings" },
];

export const LEARN_HUB_PILLARS: PillarNavItem[] = [
  { href: "/faith", label: "P1 · Faith", shortLabel: "Faith", priority: 1, iconKey: "faith" },
  { href: "/academics", label: "P2 · Study", shortLabel: "Study", priority: 2, iconKey: "academics" },
  { href: "/growth", label: "P5 · Books", shortLabel: "Books", priority: 5, iconKey: "growth" },
  { href: "/coding", label: "P6 · Coding", shortLabel: "Code", priority: 6, iconKey: "coding" },
];
