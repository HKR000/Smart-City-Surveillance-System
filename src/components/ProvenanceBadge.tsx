import React from "react";
import { CivicProvenance } from "../types";
import { Radio, CheckCircle, Cpu, HelpCircle, AlertTriangle, Clock, Slash } from "lucide-react";

interface ProvenanceBadgeProps {
  provenance?: CivicProvenance | string;
  size?: "sm" | "md";
  showIcon?: boolean;
}

export default function ProvenanceBadge({
  provenance = "VERIFIED",
  size = "sm",
  showIcon = true,
}: ProvenanceBadgeProps) {
  const p = (provenance.toUpperCase() as CivicProvenance) || "VERIFIED";

  const config: Record<
    CivicProvenance,
    { label: string; bg: string; text: string; border: string; desc: string; icon: React.ReactNode }
  > = {
    LIVE: {
      label: "LIVE",
      bg: "bg-emerald-500/15",
      text: "text-emerald-400",
      border: "border-emerald-500/30",
      desc: "Real-time stream directly from authenticated field node or hardware sensor",
      icon: <Radio className="w-3 h-3 animate-pulse" />,
    },
    VERIFIED: {
      label: "VERIFIED",
      bg: "bg-blue-500/15",
      text: "text-blue-400",
      border: "border-blue-500/30",
      desc: "Officially validated and confirmed by municipal authority or field worker",
      icon: <CheckCircle className="w-3 h-3" />,
    },
    ESTIMATED: {
      label: "ESTIMATED",
      bg: "bg-amber-500/15",
      text: "text-amber-400",
      border: "border-amber-500/30",
      desc: "Calculated via mathematical routing / traffic speed corridor models",
      icon: <Clock className="w-3 h-3" />,
    },
    "AI-GENERATED": {
      label: "AI-ASSISTED",
      bg: "bg-purple-500/15",
      text: "text-purple-400",
      border: "border-purple-500/30",
      desc: "Synthesized by Gemini multimodal vision or policy recommendation model",
      icon: <Cpu className="w-3 h-3" />,
    },
    SIMULATED: {
      label: "SIMULATED",
      bg: "bg-cyan-500/15",
      text: "text-cyan-400",
      border: "border-cyan-500/30",
      desc: "Synthetic test scenario running on simulated digital twin adapter",
      icon: <HelpCircle className="w-3 h-3" />,
    },
    STALE: {
      label: "STALE",
      bg: "bg-orange-500/15",
      text: "text-orange-400",
      border: "border-orange-500/30",
      desc: "Data exceeds freshness TTL threshold; awaiting telemetry refresh",
      icon: <AlertTriangle className="w-3 h-3" />,
    },
    UNAVAILABLE: {
      label: "OFFLINE",
      bg: "bg-zinc-800/60",
      text: "text-zinc-400",
      border: "border-zinc-700/40",
      desc: "Hardware or API connection temporarily unreachable",
      icon: <Slash className="w-3 h-3" />,
    },
  };

  const item = config[p] || config.VERIFIED;

  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[9px] gap-1"
      : "px-2.5 py-1 text-[11px] gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-mono font-bold tracking-wider rounded-md border backdrop-blur-sm cursor-help transition-all ${item.bg} ${item.text} ${item.border} ${sizeClasses}`}
      title={`${item.label}: ${item.desc}`}
    >
      {showIcon && item.icon}
      <span>{item.label}</span>
    </span>
  );
}
