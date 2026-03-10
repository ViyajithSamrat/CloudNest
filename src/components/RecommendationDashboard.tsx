
"use client";

import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Cloud, 
  Server, 
  Database, 
  DollarSign, 
  Layers, 
  CheckCircle2, 
  Zap, 
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Cpu
} from "lucide-react";

export function RecommendationDashboard() {
  const { recommendation, reset } = useCloudNestStore();

  if (!recommendation) return null;

  return (
    <div className="space-y-8 py-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight mb-2">
            Infrastructure Recommendation for <span className="text-primary">{recommendation.project_name}</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            {recommendation.summary}
          </p>
        </div>
        <Button variant="outline" className="border-white/10 shrink-0" onClick={reset}>
          <RotateCcw className="w-4 h-4 mr-2" /> Start Over
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Recommendation */}
        <GlassCard 
          title="Cloud Provider" 
          subtitle="Top Match" 
          className="md:col-span-1"
          icon={<Cloud />}
        >
          <div className="flex items-center gap-3 mb-4">
            <Badge className="bg-primary hover:bg-primary text-white text-lg px-4 py-1">
              {recommendation.recommendation.cloud_provider}
            </Badge>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {recommendation.recommendation.provider_reason}
          </p>
        </GlassCard>

        <GlassCard 
          title="Compute & Service" 
          subtitle="Core Architecture" 
          className="md:col-span-1"
          icon={<Cpu />}
        >
          <div className="font-headline font-bold text-xl mb-2 text-primary">
            {recommendation.recommendation.primary_service}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground mb-4">
            {recommendation.recommendation.service_reason}
          </p>
          <Badge variant="outline" className="border-white/20">
            {recommendation.recommendation.resource_type}
          </Badge>
        </GlassCard>

        <GlassCard 
          title="Cost Estimate" 
          subtitle="Monthly Outlook" 
          className="md:col-span-1"
          icon={<DollarSign />}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-3xl font-bold text-secondary">{recommendation.cost_estimate.estimated_monthly_cost}</span>
            <Badge className="bg-secondary/20 text-secondary border-none">{recommendation.cost_estimate.cost_tier} Tier</Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-4">{recommendation.cost_estimate.monthly_traffic}</p>
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Savings Tips</p>
            {recommendation.cost_estimate.cost_saving_tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <Zap className="w-3 h-3 text-secondary shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Technical stack */}
        <GlassCard 
          title="Architecture Detail" 
          subtitle="System Components" 
          className="md:col-span-2"
          icon={<Layers />}
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StackItem icon={<Layers />} label="Pattern" value={recommendation.recommendation.architecture_pattern} />
            <StackItem icon={<Database />} label="Database" value={recommendation.recommendation.database} />
            <StackItem icon={<Server />} label="Storage" value={recommendation.recommendation.storage || "N/A"} />
            <StackItem icon={<Zap />} label="CDN/Edge" value={recommendation.recommendation.cdn || "N/A"} />
          </div>
        </GlassCard>

        <GlassCard 
          title="DevOps Tooling" 
          subtitle="CI/CD Strategy" 
          className="md:col-span-1"
          icon={<ShieldCheck />}
        >
          <p className="text-sm text-primary font-bold mb-2">
            {recommendation.recommendation.ci_cd || "Integrated Platform Tools"}
          </p>
          <p className="text-xs text-muted-foreground">
            Streamlined deployment pipeline focused on your project stage.
          </p>
        </GlassCard>

        {/* Why this choice? */}
        <GlassCard 
          title="Technical Rationale" 
          subtitle="Why we chose this stack" 
          className="md:col-span-3"
          icon={<CheckCircle2 />}
        >
          <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
            {recommendation.decision_rationale}
          </p>
        </GlassCard>

        {/* Alternatives */}
        <div className="md:col-span-2 space-y-4">
          <h4 className="font-headline font-bold text-lg flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-primary" /> Worth Considering
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendation.alternatives.map((alt, i) => (
              <GlassCard key={i} className="py-4 px-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-primary">{alt.provider}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 h-5 uppercase">{alt.service}</Badge>
                </div>
                <p className="text-xs text-muted-foreground italic">Trade-off: {alt.trade_off}</p>
              </GlassCard>
            ))}
          </div>
        </div>

        {/* Next Steps */}
        <GlassCard 
          title="Action Plan" 
          subtitle="How to deploy" 
          className="md:col-span-1"
          icon={<ArrowRight />}
        >
          <div className="space-y-3">
            {recommendation.next_steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <p className="text-xs leading-tight">{step}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function StackItem({ icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="text-xs font-bold line-clamp-1">{value}</div>
    </div>
  )
}
