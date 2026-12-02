import React from "react";

export type CardElevation = "0" | "1" | "2" | "3";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: CardElevation;
  interactive?: boolean;
  padded?: boolean;
}

const elevationStyles: Record<CardElevation, string> = {
  "0": "bg-[#090d16] border border-white/5 shadow-none",
  "1": "bg-[#0f1422] border border-white/[0.08] shadow-sm",
  "2": "bg-[#161c2e] border border-white/[0.12] shadow-md",
  "3": "bg-[#1e263d] border border-white/[0.18] shadow-lg",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      elevation = "1",
      interactive = false,
      padded = true,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`rounded-2xl backdrop-blur-sm transition-all duration-200 ${
          elevationStyles[elevation]
        } ${interactive ? "card-interactive cursor-pointer" : ""} ${
          padded ? "p-5" : ""
        } ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = "",
  children,
  ...props
}) => (
  <div className={`flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3 mb-4 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className = "",
  children,
  ...props
}) => (
  <h3 className={`font-display text-sm md:text-base font-bold text-white tracking-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className = "",
  children,
  ...props
}) => (
  <p className={`text-xs text-slate-400 font-sans leading-relaxed ${className}`} {...props}>
    {children}
  </p>
);

export default Card;
