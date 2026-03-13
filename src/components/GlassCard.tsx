
"use client";

import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
}

export function GlassCard({ children, className, title, subtitle, icon, ...props }: GlassCardProps) {
  return (
    <div className={cn("glass p-6 rounded-xl", className)} {...props}>
      {(title || icon) && (
        <div className="flex items-center gap-3 mb-4">
          {icon && <div className="p-2 bg-primary/20 rounded-lg text-primary">{icon}</div>}
          <div>
            {title && <h3 className="font-headline text-lg font-bold tracking-tight">{title}</h3>}
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
      )}
      <div className="relative">
        {children}
      </div>
    </div>
  );
}
