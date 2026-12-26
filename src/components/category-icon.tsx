import { BookOpen, BriefcaseBusiness, CarFront, CircleEllipsis, Dumbbell, Gift, HeartPulse, House, Landmark, Bike, PartyPopper, Percent, ReceiptText, Repeat, ShoppingBasket, Sparkles, Tag, TreePalm, Wallet, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  BriefcaseBusiness, Sparkles, Gift, Palmtree: TreePalm, CircleEllipsis, House, ReceiptText, ShoppingBasket, CarFront, HeartPulse, Dumbbell, Repeat, BookOpen, PartyPopper, Bike, Percent, Landmark, Tag, Wallet,
};

export function CategoryIcon({ name, size = 20 }: { name?: string | null; size?: number }) {
  const Icon = icons[name ?? ""] ?? Tag;
  return <Icon size={size} aria-hidden="true" />;
}
