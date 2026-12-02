import React from "react";
import { 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  Info, 
  Clock, 
  Sparkles, 
  Radio, 
  Cpu, 
  WifiOff 
} from "lucide-react";

export type BadgeVariant = 
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "ai"
  | "live"
  | "simulated"
  | "offline";

export type BadgeSize = "sm" | "md";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  showIcon?: boolean;
}

const variantStyles: Record<BadgeVariant, { container: string; defaultIcon: React.ReactNode }> = {
  success: {
    container: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    defaultIcon: <CheckCircle2 className="w-3 h-3 text-emerald-400" />,
  },
  warning: {
    container: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    defaultIcon: <AlertTriangle className="w-3 h-3 text-amber-400" />,
  },
  danger: {
    container: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    defaultIcon: <AlertOctagon className="w-3 h-3 text-rose-400" />,
  },
  info: {
    container: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    defaultIcon: <Info className="w-3 h-3 text-sky-400" />,
  },
  neutral: {
    container: "bg-slate-800/80 text-slate-300 border-slate-700/60",
    defaultIcon: <Clock className="w-3 h-3 text-slate-400" />,
  },
  ai: {
    container: "bg-violet-500/10 text-violet-300 border-violet-500/20",
    defaultIcon: <Sparkles className="w-3 h-3 text-violet-400" />,
  },
  live: {
    container: "bg-cyan-500/10 text-cyan-300 border-cyan-500/25",
    defaultIcon: <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />,
  },
  simulated: {
    container: "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/20",
    defaultIcon: <Cpu className="w-3 h-3 text-fuchsia-400" />,
  },
  offline: {
    container: "bg-slate-900/90 text-slate-400 border-slate-800",
    defaultIcon: <WifiOff className="w-3 h-3 text-slate-500" />,
  },
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "neutral",
  size = "md",
  icon,
  showIcon = true,
  className = "",
  children,
  ...props
}) => {
  const config = variantStyles[variant];
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-medium rounded-full border tracking-wide select-none ${config.container} ${sizeClasses} ${className}`}
      {...props}
    >
      {showIcon && (icon || config.defaultIcon)}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
