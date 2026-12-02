import React, { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = 
  | "primary"
  | "secondary"
  | "tertiary"
  | "danger"
  | "ghost"
  | "ai";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 
    "bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold shadow-sm hover:shadow active:bg-sky-500/90",
  secondary: 
    "bg-slate-800/90 hover:bg-slate-800 text-slate-100 border border-white/10 hover:border-white/20 active:bg-slate-700/80",
  tertiary: 
    "bg-slate-900/60 hover:bg-slate-800/60 text-slate-300 border border-white/5 hover:border-white/10 active:bg-slate-800",
  danger: 
    "bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-sm active:bg-rose-700",
  ghost: 
    "bg-transparent hover:bg-white/5 text-slate-300 hover:text-white active:bg-white/10",
  ai: 
    "bg-violet-600/90 hover:bg-violet-500 text-white font-semibold border border-violet-400/30 shadow-sm active:bg-violet-700",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1 text-xs rounded-lg gap-1.5",
  md: "px-3.5 py-2 text-xs rounded-xl gap-2",
  lg: "px-5 py-2.5 text-sm rounded-xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      className = "",
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
export default Button;
