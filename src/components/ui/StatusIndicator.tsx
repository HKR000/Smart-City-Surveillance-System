import React from "react";

export type StatusType = 
  | "live" 
  | "active" 
  | "standby" 
  | "warning" 
  | "danger" 
  | "offline"
  | "info"
  | "success"
  | "neutral"
  | "simulated"
  | "ai";

export interface StatusIndicatorProps {
  status?: StatusType | string;
  label?: string;
  showPulse?: boolean;
  pulse?: boolean;
  className?: string;
}

const statusColors: Record<string, { dot: string; ping?: string; text: string }> = {
  live: {
    dot: "bg-cyan-400",
    ping: "bg-cyan-400",
    text: "text-cyan-300",
  },
  active: {
    dot: "bg-emerald-400",
    ping: "bg-emerald-400",
    text: "text-emerald-300",
  },
  success: {
    dot: "bg-emerald-400",
    ping: "bg-emerald-400",
    text: "text-emerald-300",
  },
  info: {
    dot: "bg-sky-400",
    ping: "bg-sky-400",
    text: "text-sky-300",
  },
  standby: {
    dot: "bg-slate-400",
    text: "text-slate-300",
  },
  neutral: {
    dot: "bg-slate-400",
    text: "text-slate-300",
  },
  warning: {
    dot: "bg-amber-400",
    ping: "bg-amber-400",
    text: "text-amber-300",
  },
  danger: {
    dot: "bg-rose-500",
    ping: "bg-rose-500",
    text: "text-rose-300",
  },
  simulated: {
    dot: "bg-purple-400",
    ping: "bg-purple-400",
    text: "text-purple-300",
  },
  ai: {
    dot: "bg-indigo-400",
    ping: "bg-indigo-400",
    text: "text-indigo-300",
  },
  offline: {
    dot: "bg-slate-600",
    text: "text-slate-400",
  },
};

const DEFAULT_CONFIG = {
  dot: "bg-slate-400",
  text: "text-slate-300",
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status = "standby",
  label,
  showPulse = true,
  pulse,
  className = "",
}) => {
  const config = (status && statusColors[status]) ? statusColors[status] : DEFAULT_CONFIG;
  const shouldPulse = pulse !== undefined ? pulse : showPulse;

  return (
    <span 
      className={`inline-flex items-center gap-2 font-mono text-xs ${className}`}
      role="status"
      aria-label={label || status}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {shouldPulse && config.ping && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ping}`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
      </span>
      {label && <span className={`font-medium ${config.text}`}>{label}</span>}
    </span>
  );
};

export default StatusIndicator;
