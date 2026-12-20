import { Motorbike, PartyPopper, PawPrint, TreePine } from "lucide-react";

const icons = {
  christmas: TreePine,
  "new-year": PartyPopper,
  riders: Motorbike,
  "pet-celebration": PawPrint,
};

export type NotificationIconKey = keyof typeof icons;

export default function NotificationIcon({ iconKey }: { iconKey: NotificationIconKey }) {
  const Icon = icons[iconKey];
  return <Icon aria-hidden="true" className="size-6 text-[#E8CF99]" />;
}
