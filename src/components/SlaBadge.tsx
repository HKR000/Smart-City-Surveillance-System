import React from "react";
import {
  Clock,
  AlertTriangle,
  Flame,
  ShieldAlert,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  UserCheck,
  Building2,
  Calendar
} from "lucide-react";
import { SlaCalculation, SlaMilestones, SlaBreachState, SlaBreachRisk } from "../types";

interface SlaBadgeProps {
  calculation?: SlaCalculation;
  compact?: boolean;
  showProgress?: boolean;
  className?: string;
}

export const SlaBadge: React.FC<SlaBadgeProps> = ({
  calculation,
  compact = false,
  showProgress = true,
  className = ""
}) => {
  if (!calculation) {
    return (
      <span className="text-[10px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
        SLA Pending
      </span>
    );
  }

  const {
    timeRemainingMinutes,
    timeElapsedMinutes,
    percentageConsumed,
    breachState,
    breachRisk,
    isBreached,
    isEscalated,
    escalationLevel,
    targetResolutionHours
  } = calculation;

  // Format hours and minutes
  const formatTime = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  // State colors and icons
  const getStateBadge = (state: SlaBreachState) => {
    switch (state) {
      case "ESCALATED":
        return {
          bg: "bg-purple-950/80 text-purple-300 border-purple-800/80 ring-1 ring-purple-500/40",
          icon: <Flame className="w-3 h-3 text-purple-400 animate-pulse" />,
          label: `ESCALATED (L${escalationLevel})`
        };
      case "BREACHED":
        return {
          bg: "bg-rose-950/90 text-rose-300 border-rose-800 ring-1 ring-rose-500/40",
          icon: <ShieldAlert className="w-3 h-3 text-rose-400 animate-pulse" />,
          label: "BREACHED"
        };
      case "AT_RISK":
        return {
          bg: "bg-amber-950/80 text-amber-300 border-amber-700/80",
          icon: <AlertTriangle className="w-3 h-3 text-amber-400" />,
          label: "AT RISK"
        };
      case "WARNING":
        return {
          bg: "bg-yellow-950/70 text-yellow-300 border-yellow-700/70",
          icon: <Clock className="w-3 h-3 text-yellow-400" />,
          label: "WARNING"
        };
      case "HEALTHY":
      default:
        return {
          bg: "bg-emerald-950/60 text-emerald-300 border-emerald-800/60",
          icon: <CheckCircle2 className="w-3 h-3 text-emerald-400" />,
          label: "HEALTHY"
        };
    }
  };

  const badgeStyle = getStateBadge(breachState);

  // Compact layout (e.g. for table rows or small cards)
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${className}`}>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold uppercase border ${badgeStyle.bg}`}
        >
          {badgeStyle.icon}
          <span>{badgeStyle.label}</span>
        </span>
        <span className={`font-semibold ${isBreached ? "text-rose-400 font-bold" : "text-slate-300"}`}>
          {isBreached ? `+${formatTime(Math.abs(timeElapsedMinutes - targetResolutionHours * 60))} past` : `${formatTime(timeRemainingMinutes)} left`}
        </span>
      </div>
    );
  }

  // Full Badge layout with progress bar
  return (
    <div className={`space-y-1.5 font-mono ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-bold uppercase border text-[11px] ${badgeStyle.bg}`}
        >
          {badgeStyle.icon}
          <span>{badgeStyle.label}</span>
        </span>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-400">
            {formatTime(timeElapsedMinutes)} / {targetResolutionHours}h ({percentageConsumed}%)
          </span>
          <span
            className={`font-bold flex items-center gap-1 ${
              isBreached ? "text-rose-400" : breachState === "AT_RISK" ? "text-amber-400" : "text-emerald-400"
            }`}
          >
            <Clock className="w-3 h-3" />
            {isBreached ? `Overdue by ${formatTime(Math.abs(timeElapsedMinutes - targetResolutionHours * 60))}` : `${formatTime(timeRemainingMinutes)} remaining`}
          </span>
        </div>
      </div>

      {showProgress && (
        <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden border border-slate-700/50">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              isBreached
                ? "bg-rose-500"
                : breachState === "AT_RISK"
                ? "bg-amber-400"
                : breachState === "WARNING"
                ? "bg-yellow-400"
                : "bg-emerald-400"
            }`}
            style={{ width: `${Math.min(percentageConsumed, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};

interface SlaTimelineProps {
  milestones?: SlaMilestones;
  calculation?: SlaCalculation;
  className?: string;
}

export const SlaTimeline: React.FC<SlaTimelineProps> = ({
  milestones,
  calculation,
  className = ""
}) => {
  if (!milestones) {
    return (
      <div className="text-xs text-slate-500 italic p-3 border border-slate-800 rounded-lg">
        No lifecycle milestones logged yet.
      </div>
    );
  }

  const steps = [
    { key: "reported_at", label: "Reported", time: milestones.reported_at },
    { key: "acknowledged_at", label: "Acknowledged", time: milestones.acknowledged_at },
    { key: "assigned_at", label: "Assigned", time: milestones.assigned_at },
    { key: "started_at", label: "Work Started", time: milestones.started_at },
    { key: "resolved_at", label: "Resolved", time: milestones.resolved_at },
    { key: "verified_at", label: "Citizen Verified", time: milestones.verified_at },
    { key: "closed_at", label: "Closed & Archived", time: milestones.closed_at }
  ];

  return (
    <div className={`space-y-3 font-mono text-xs ${className}`}>
      <div className="flex items-center justify-between pb-1 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="font-bold text-slate-300 uppercase">Operational Milestone Timeline</span>
        {calculation && (
          <span className="text-cyan-400">
            Policy: {calculation.policyAppliedId} ({calculation.targetResolutionHours}h Benchmark)
          </span>
        )}
      </div>

      <div className="relative pl-6 space-y-3 border-l-2 border-slate-800 ml-2">
        {steps.map((step, idx) => {
          const isCompleted = !!step.time;
          return (
            <div key={step.key} className="relative">
              <div
                className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center text-[9px] ${
                  isCompleted
                    ? "bg-cyan-500 border-cyan-400 text-black font-bold"
                    : "bg-slate-900 border-slate-700 text-slate-500"
                }`}
              >
                {isCompleted ? "✓" : idx + 1}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className={`font-semibold ${isCompleted ? "text-slate-200" : "text-slate-500"}`}>
                  {step.label}
                </span>
                <span className="text-[11px] text-slate-400">
                  {step.time ? new Date(step.time).toLocaleString() : "Pending"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {calculation?.isEscalated && (
        <div className="p-3 rounded-lg bg-purple-950/30 border border-purple-800/60 text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-purple-300 font-bold uppercase">
            <Flame className="w-4 h-4 text-purple-400" />
            <span>Escalated to Level {calculation.escalationLevel}: {calculation.escalatedTo || "Executive Directorate"}</span>
          </div>
          {calculation.escalatedAt && (
            <div className="text-[11px] text-slate-400">
              Escalation Timestamp: {new Date(calculation.escalatedAt).toLocaleString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SlaBadge;
