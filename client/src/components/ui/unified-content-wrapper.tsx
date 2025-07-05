import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface UnifiedContentWrapperProps {
  children: ReactNode;
  title?: string;
  description?: string;
  className?: string;
  variant?: "default" | "compact" | "padded";
}

export function UnifiedContentWrapper({ 
  children, 
  title, 
  description, 
  className,
  variant = "default" 
}: UnifiedContentWrapperProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "compact":
        return "p-4";
      case "padded":
        return "p-8";
      default:
        return "p-6";
    }
  };

  return (
    <div className={cn("w-full", className)}>
      {(title || description) && (
        <div className="mb-6">
          {title && (
            <h3 className="text-lg font-semibold text-foreground mb-2 leading-tight">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </div>
      )}
      <div className={cn(
        "bg-card rounded-lg border border-border shadow-sm",
        getVariantStyles()
      )}>
        {children}
      </div>
    </div>
  );
}

// Unified section component for consistent layout
interface UnifiedSectionProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
  headerAction?: ReactNode;
}

export function UnifiedSection({ 
  children, 
  title, 
  subtitle, 
  className,
  headerAction 
}: UnifiedSectionProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {(title || subtitle || headerAction) && (
        <div className="flex items-center justify-between">
          <div>
            {title && (
              <h4 className="text-base font-medium text-foreground leading-tight">
                {title}
              </h4>
            )}
            {subtitle && (
              <p className="text-sm text-muted-foreground mt-1 leading-normal">
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && (
            <div className="flex-shrink-0">
              {headerAction}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

// Unified grid layout for consistent spacing
interface UnifiedGridProps {
  children: ReactNode;
  cols?: 1 | 2 | 3 | 4;
  gap?: "sm" | "md" | "lg";
  className?: string;
}

export function UnifiedGrid({ 
  children, 
  cols = 2, 
  gap = "md",
  className 
}: UnifiedGridProps) {
  const getColsClass = () => {
    switch (cols) {
      case 1: return "grid-cols-1";
      case 2: return "grid-cols-1 md:grid-cols-2";
      case 3: return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
      case 4: return "grid-cols-1 md:grid-cols-2 lg:grid-cols-4";
      default: return "grid-cols-1 md:grid-cols-2";
    }
  };

  const getGapClass = () => {
    switch (gap) {
      case "sm": return "gap-3";
      case "md": return "gap-4";
      case "lg": return "gap-6";
      default: return "gap-4";
    }
  };

  return (
    <div className={cn(
      "grid",
      getColsClass(),
      getGapClass(),
      className
    )}>
      {children}
    </div>
  );
}

// Unified card component with consistent styling
interface UnifiedCardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  badge?: ReactNode;
  action?: ReactNode;
  variant?: "default" | "highlighted" | "muted";
  className?: string;
}

export function UnifiedCard({ 
  children, 
  title, 
  subtitle, 
  badge,
  action,
  variant = "default",
  className 
}: UnifiedCardProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "highlighted":
        return "bg-forest-50 border-forest-200 dark:bg-forest-900/20 dark:border-forest-800";
      case "muted":
        return "bg-muted/50 border-muted";
      default:
        return "bg-card border-border";
    }
  };

  return (
    <div className={cn(
      "rounded-lg border p-4 space-y-3 transition-colors",
      getVariantStyles(),
      className
    )}>
      {(title || subtitle || badge || action) && (
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {title && (
                <h5 className="text-sm font-medium text-foreground leading-tight truncate">
                  {title}
                </h5>
              )}
              {badge && badge}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1 leading-normal">
                {subtitle}
              </p>
            )}
          </div>
          {action && (
            <div className="flex-shrink-0 ml-2">
              {action}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}