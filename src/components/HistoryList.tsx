
"use client";

import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Cloud, ArrowRight, Calendar, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

// Mock data for history
const MOCK_HISTORY = [
  { id: '1', name: 'HealthSync MVP', provider: 'GCP', date: '2024-03-15', cost: 'Free' },
  { id: '2', name: 'RetailHub Pro', provider: 'AWS', date: '2024-03-10', cost: '$45/mo' },
  { id: '3', name: 'Personal Portfolio', provider: 'Azure', date: '2024-02-28', cost: 'Free' },
];

export function HistoryList() {
  const { setView } = useCloudNestStore();

  return (
    <div className="max-w-4xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-headline text-2xl font-bold tracking-tight">Audit History</h2>
          <p className="text-sm text-muted-foreground">Revisit your generated infrastructure strategies</p>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search projects..." className="pl-9 bg-white/5 border-white/10" />
        </div>
      </div>

      <div className="grid gap-4">
        {MOCK_HISTORY.map((item) => (
          <GlassCard key={item.id} className="py-4 flex items-center justify-between group glass-hover">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                <Cloud className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg">{item.name}</h3>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {item.date}</span>
                  <span className="w-1 h-1 rounded-full bg-white/20" />
                  <span className="text-primary font-medium">{item.provider} Solution</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-0.5">Est. Cost</p>
                <p className="text-sm font-bold text-secondary">{item.cost}</p>
              </div>
              <Button size="icon" variant="ghost" className="rounded-full group-hover:bg-primary group-hover:text-white transition-all">
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </GlassCard>
        ))}

        <div className="mt-8 p-12 border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <PlusCircle className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-headline font-bold text-xl mb-2">New Audit?</h3>
          <p className="text-sm text-muted-foreground max-w-xs mb-6">
            Get an AI-powered infrastructure recommendation for your next big idea.
          </p>
          <Button onClick={() => setView('form')} className="bg-primary hover:bg-primary/90 px-8">
            Create Strategy
          </Button>
        </div>
      </div>
    </div>
  );
}

import { PlusCircle } from "lucide-react";
