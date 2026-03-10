"use client";

import React, { useState, useEffect } from 'react';

export function GlassyBackground() {
  const [columnScales, setColumnScales] = useState<number[]>([]);

  useEffect(() => {
    // Generate random scales only on the client after hydration to avoid mismatches
    const scales = Array.from({ length: 24 }).map(() => 0.8 + Math.random() * 0.4);
    setColumnScales(scales);
  }, []);

  return (
    <div className="fixed inset-0 -z-20 overflow-hidden pointer-events-none bg-[#050508]">
      {/* The Column Frame */}
      <div className="absolute inset-0 flex px-4">
        {Array.from({ length: 24 }).map((_, i) => (
          <div 
            key={i} 
            className="glassy-column" 
            style={{ 
              opacity: Math.max(0.2, 1 - Math.abs(i - 11.5) / 12),
              transform: columnScales[i] ? `scaleY(${columnScales[i]})` : 'scaleY(1)',
              transition: 'transform 1s ease-out',
            }} 
          />
        ))}
      </div>
      
      {/* Central Glow Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050508] via-transparent to-[#050508] opacity-80" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[60vh] bg-primary/5 blur-[120px] rounded-full" />
      
      {/* Subtle Noise Texture */}
      <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} />
    </div>
  );
}
