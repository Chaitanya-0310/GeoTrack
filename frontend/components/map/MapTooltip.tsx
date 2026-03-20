"use client";

import { useEffect, useRef, useState } from "react";

interface MapTooltipProps {
  x: number;
  y: number;
  children: React.ReactNode;
}

export function MapTooltip({ x, y, children }: MapTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x + 12, top: y - 12 });

  useEffect(() => {
    if (ref.current) {
      const { width, height } = ref.current.getBoundingClientRect();
      const windowW = window.innerWidth;
      const windowH = window.innerHeight;
      setPos({
        left: x + width + 12 > windowW ? x - width - 12 : x + 12,
        top: y + height > windowH ? y - height : y - 12,
      });
    }
  }, [x, y]);

  return (
    <div
      ref={ref}
      className="absolute z-50 pointer-events-none glass-card p-3 text-sm min-w-[160px]"
      style={{ left: pos.left, top: pos.top }}
    >
      {children}
    </div>
  );
}
