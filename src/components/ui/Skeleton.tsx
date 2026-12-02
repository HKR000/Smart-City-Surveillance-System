import React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "rectangular" | "circular";
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = "text",
  width,
  height,
  className = "",
  style,
  ...props
}) => {
  const variantStyles = {
    text: "h-4 rounded-md",
    rectangular: "rounded-xl",
    circular: "rounded-full shrink-0",
  };

  return (
    <div
      className={`animate-shimmer bg-slate-800/40 ${variantStyles[variant]} ${className}`}
      style={{
        width: width,
        height: height,
        ...style,
      }}
      aria-hidden="true"
      {...props}
    />
  );
};

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`p-5 rounded-2xl bg-[#0f1422] border border-white/[0.08] space-y-3 ${className}`}>
    <div className="flex items-center justify-between">
      <Skeleton variant="text" className="w-1/3 h-4" />
      <Skeleton variant="rectangular" className="w-16 h-5" />
    </div>
    <Skeleton variant="text" className="w-3/4 h-6" />
    <Skeleton variant="text" className="w-full h-3" />
    <Skeleton variant="text" className="w-2/3 h-3" />
    <div className="pt-2 flex justify-between items-center">
      <Skeleton variant="text" className="w-20 h-4" />
      <Skeleton variant="rectangular" className="w-16 h-7" />
    </div>
  </div>
);

export default Skeleton;
