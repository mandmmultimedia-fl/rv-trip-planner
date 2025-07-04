import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, ChevronDown } from "lucide-react";

interface MobileEnhancementsProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function MobileEnhancements({ onRefresh, isRefreshing = false }: MobileEnhancementsProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [startY, setStartY] = useState(0);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    
    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        setStartY(e.touches[0].clientY);
        setIsPulling(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isPulling && window.scrollY === 0) {
        const currentY = e.touches[0].clientY;
        const distance = Math.max(0, Math.min(120, currentY - startY));
        setPullDistance(distance);
        
        if (distance > 0) {
          e.preventDefault();
        }
      }
    };

    const handleTouchEnd = () => {
      if (isPulling) {
        if (pullDistance > 80 && onRefresh) {
          onRefresh();
        }
        setIsPulling(false);
        setPullDistance(0);
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      if (timeout) clearTimeout(timeout);
    };
  }, [isPulling, pullDistance, startY, onRefresh]);

  return (
    <>
      {/* Pull to refresh indicator */}
      {(isPulling || isRefreshing) && (
        <div 
          className="fixed top-0 left-0 right-0 bg-forest text-white text-center py-3 z-50 transition-transform duration-200"
          style={{
            transform: `translateY(${isPulling ? Math.min(pullDistance - 80, 0) : (isRefreshing ? 0 : -100)}px)`
          }}
        >
          <div className="flex items-center justify-center space-x-2">
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="text-sm">
              {isRefreshing ? 'Refreshing...' : (pullDistance > 80 ? 'Release to refresh' : 'Pull to refresh')}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileButton({ 
  children, 
  onClick, 
  variant = "default", 
  size = "default",
  className = "",
  disabled = false,
  ...props 
}: any) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Button
      variant={variant}
      size={size}
      className={`touch-manipulation active:scale-95 transition-transform duration-150 ${
        isPressed ? 'scale-95' : 'scale-100'
      } ${className}`}
      disabled={disabled}
      onTouchStart={() => setIsPressed(true)}
      onTouchEnd={() => setIsPressed(false)}
      onTouchCancel={() => setIsPressed(false)}
      onClick={onClick}
      {...props}
    >
      {children}
    </Button>
  );
}

export function MobileFab({ 
  children, 
  onClick, 
  className = "",
  position = "bottom-right"
}: {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  position?: "bottom-right" | "bottom-left" | "bottom-center";
}) {
  const positionClasses = {
    "bottom-right": "bottom-6 right-6",
    "bottom-left": "bottom-6 left-6", 
    "bottom-center": "bottom-6 left-1/2 transform -translate-x-1/2"
  };

  return (
    <button
      onClick={onClick}
      className={`fixed ${positionClasses[position]} w-14 h-14 bg-forest text-white rounded-full shadow-lg flex items-center justify-center touch-manipulation active:scale-90 transition-transform duration-150 z-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function MobileCardAction({ 
  children, 
  onClick, 
  className = "" 
}: {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onClick}
      className={`p-4 bg-white rounded-lg shadow-sm border touch-manipulation active:bg-gray-50 transition-colors duration-150 cursor-pointer ${className}`}
    >
      {children}
    </div>
  );
}