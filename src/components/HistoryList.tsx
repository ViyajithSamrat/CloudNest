"use client";

import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Cloud, ArrowRight, Calendar, Search, PlusCircle, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import type { CloudNestOutput } from "@/ai/flows/ai-cloud-recommendation-flow";
import { collection, query, orderBy } from "firebase/firestore";
import { useState } from "react";

export function HistoryList() {
  const { setView, setRecommendation } = useCloudNestStore();
  const { user } = useUser();
  const db = useFirestore();
  const [searchTerm, setSearchTerm] = useState("");

  const recommendationsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "users", user.uid, "recommendations"),
      orderBy("createdAt", "desc")
    );
  }, [db, user]);

  const { data: history, isLoading } = useCollection(recommendationsQuery);

  const filteredHistory = history?.filter(item => 
    item.inputProjectName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectItem = (item: Record<string, any>) => {
    // Reconstruct the CloudNestOutput format from the flattened Firestore record
    const result: CloudNestOutput = {
      is_valid_input: true,
      rejection_reason: null,
      project_name: item.outputProjectName,
      summary: item.outputSummary,
      workload_profile: item.outputWorkloadProfile || {
        hosting_preference: 'Managed by default',
        scale_profile: 'Historical recommendation',
        operations_profile: 'Historical recommendation',
        data_profile: 'Historical recommendation',
        dominant_constraints: ['Historical audit record'],
      },
      recommendation: {
        cloud_provider: item.outputRecommendationCloudProvider,
        provider_reason: item.outputRecommendationProviderReason,
        primary_service: item.outputRecommendationPrimaryService,
        service_reason: item.outputRecommendationServiceReason,
        architecture_pattern: item.outputRecommendationArchitecturePattern,
        resource_type: item.outputRecommendationResourceType,
        database: item.outputRecommendationDatabase,
        storage: item.outputRecommendationStorage,
        cdn: item.outputRecommendationCdn,
        ci_cd: item.outputRecommendationCiCd,
      },
      cost_estimate: {
        monthly_traffic: item.outputCostEstimateMonthlyTraffic,
        estimated_monthly_cost: item.outputCostEstimateEstimatedMonthlyCost,
        cost_tier: item.outputCostEstimateCostTier,
        cost_saving_tips: item.outputCostEstimateCostSavingTips,
      },
      provider_scorecard: item.outputProviderScorecard || [
        { provider: 'AWS', score: 0, verdict: 'Conditional', strengths: [], concerns: [] },
        { provider: 'GCP', score: 0, verdict: 'Conditional', strengths: [], concerns: [] },
        { provider: 'Azure', score: 0, verdict: 'Conditional', strengths: [], concerns: [] },
      ],
      alternatives: item.outputAlternatives || [],
      decision_rationale: item.outputDecisionRationale,
      assumptions: item.outputAssumptions || [],
      risks: item.outputRisks || [],
      next_steps: item.outputNextSteps,
    };
    
    setRecommendation(result);
    setView('dashboard');
  };

  return (
    <div className="max-w-4xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="font-headline text-2xl font-bold tracking-tight">Audit History</h2>
          <p className="text-sm text-muted-foreground">Revisit your generated infrastructure strategies</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search projects..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-white/5 border-white/10" 
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredHistory && filteredHistory.length > 0 ? (
            filteredHistory.map((item) => (
              <div key={item.id} onClick={() => handleSelectItem(item)} className="cursor-pointer">
              <GlassCard className="py-4 flex items-center justify-between group glass-hover">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                    <Cloud className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-headline font-bold text-lg">{item.inputProjectName}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> 
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                      <span className="w-1 h-1 rounded-full bg-white/20" />
                      <span className="text-primary font-medium">{item.outputRecommendationCloudProvider} Solution</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="text-right hidden sm:block">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-0.5">Est. Cost</p>
                    <p className="text-sm font-bold text-secondary">{item.outputCostEstimateEstimatedMonthlyCost}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="rounded-full group-hover:bg-primary group-hover:text-white transition-all">
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </GlassCard>
              </div>
            ))
          ) : (
            <div className="mt-8 p-12 border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <PlusCircle className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-headline font-bold text-xl mb-2">No Audits Found</h3>
              <p className="text-sm text-muted-foreground max-w-xs mb-6">
                {searchTerm ? "No projects match your search criteria." : "Get an AI-powered infrastructure recommendation for your next big idea."}
              </p>
              <Button onClick={() => setView('form')} className="bg-primary hover:bg-primary/90 px-8">
                Create Strategy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
