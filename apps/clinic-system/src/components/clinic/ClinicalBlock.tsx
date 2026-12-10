import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";

export default function ClinicalBlock({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div style={{ ...listRowStyle, alignItems: "flex-start" }}>
      <span style={listTileStyle}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text-1)", lineHeight: 1.35 }}>{title}</p>
        <div style={{ marginTop: 8 }}>{children}</div>
      </div>
    </div>
  );
}
