
"use client";

import { useState } from "react";
import { History, PlusCircle, User, Zap, LogOut, Settings, CreditCard, Sparkles, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { cn } from "@/lib/utils";
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { isOwner } from "@/lib/config";
import { SettingsPanel } from "@/components/SettingsPanel";

export function Header() {
  const { view, setView, reset } = useCloudNestStore();
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const ownerMode = isOwner(user?.email);

  const userProfileQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, "users", user.uid);
  }, [db, user]);

  const { data: profile } = useDoc(userProfileQuery);

  const handleSignOut = () => {
    if (auth) {
      auth.signOut();
      reset();
    }
  };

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
            <span className="text-xs font-bold text-white flex items-center gap-1">
              {ownerMode && <Crown className="w-3 h-3 text-yellow-400" />}
              {user?.isAnonymous ? "Guest Account" : user?.displayName || user?.email?.split('@')[0] || "Pro Account"}
            </span>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-secondary animate-pulse" />
              <span className="text-[10px] text-primary font-bold">
                {ownerMode ? '∞ Credits' : `${profile?.credits ?? '...'} Credits`}
              </span>
            </div>
          </div>
          
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <div className="w-10 h-10 rounded-full border-2 border-white/10 p-0.5 group cursor-pointer overflow-hidden">
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-primary/20 to-secondary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                  <User className="w-5 h-5" />
                </div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-[#0D0D14] border-white/10 text-white rounded-xl p-2 mt-2">
              <DropdownMenuLabel className="font-headline text-sm font-bold tracking-tight px-3 py-2">
                My Account
              </DropdownMenuLabel>
              <div className="px-3 pb-2 text-[10px] text-muted-foreground truncate">
                {user?.email || "Anonymous User"}
              </div>
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem 
                onClick={() => setSettingsOpen(true)}
                className="rounded-lg gap-2 cursor-pointer focus:bg-secondary/20 focus:text-secondary transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                <span>Buy Credits</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setSettingsOpen(true)}
                className="rounded-lg gap-2 cursor-pointer focus:bg-primary/20 focus:text-primary transition-colors"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem 
                onClick={handleSignOut}
                className="rounded-lg gap-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <SettingsPanel open={settingsOpen} onOpenChange={setSettingsOpen} />
      </div>
    </header>
  );
}
