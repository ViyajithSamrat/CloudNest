"use client";

import { Cloud, History, PlusCircle, User, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { cn } from "@/lib/utils";

export function Header() {
  const { view, setView, reset } = useCloudNestStore();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#050508]/80 backdrop-blur-xl">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        <div 
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => { setView('form'); reset(); }}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center glow-primary group-hover:scale-105 transition-all duration-300">
            <Zap className="text-white w-6 h-6 fill-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-2xl font-bold tracking-tighter leading-none">
              CloudNest
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold">
              Infrastructure AI
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center p-1 bg-white/5 rounded-full border border-white/5">
          <Button 
            variant="ghost" 
            className={cn(
              "rounded-full gap-2 px-6 transition-all duration-300", 
              view === 'form' ? "bg-primary text-white glow-primary" : "text-muted-foreground hover:text-white"
            )}
            onClick={() => setView('form')}
          >
            <PlusCircle className="w-4 h-4" />
            Audit
          </Button>
          <Button 
            variant="ghost" 
            className={cn(
              "rounded-full gap-2 px-6 transition-all duration-300", 
              view === 'history' ? "bg-primary text-white glow-primary" : "text-muted-foreground hover:text-white"
            )}
            onClick={() => setView('history')}
          >
            <History className="w-4 h-4" />
            History
          </Button>
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-xs font-bold text-white">Trial Account</span>
            <span className="text-[10px] text-primary font-bold">5 Credits left</span>
          </div>
          <div className="w-10 h-10 rounded-full border-2 border-white/10 p-0.5 group cursor-pointer overflow-hidden">
            <div className="w-full h-full rounded-full bg-gradient-to-tr from-primary/20 to-secondary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <User className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
