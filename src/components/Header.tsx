
"use client";

import { Cloud, History, PlusCircle, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { cn } from "@/lib/utils";

export function Header() {
  const { view, setView, reset } = useCloudNestStore();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => { setView('form'); reset(); }}
        >
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_15px_rgba(94,122,255,0.4)] group-hover:scale-110 transition-transform">
            <Cloud className="text-white w-6 h-6" />
          </div>
          <span className="font-headline text-xl font-bold tracking-tighter text-glow">
            CloudNest <span className="text-primary">Advisor</span>
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          <Button 
            variant="ghost" 
            className={cn("gap-2 text-sm", view === 'form' && "bg-primary/10 text-primary")}
            onClick={() => setView('form')}
          >
            <PlusCircle className="w-4 h-4" />
            New Audit
          </Button>
          <Button 
            variant="ghost" 
            className={cn("gap-2 text-sm", view === 'history' && "bg-primary/10 text-primary")}
            onClick={() => setView('history')}
          >
            <History className="w-4 h-4" />
            History
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="hidden sm:flex border-white/10 hover:bg-white/5">
            <LogIn className="w-4 h-4 mr-2" />
            Login
          </Button>
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-accent-foreground">
            <User className="w-5 h-5" />
          </div>
        </div>
      </div>
    </header>
  );
}
