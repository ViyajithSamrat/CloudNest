"use client";

import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Cloud, 
  Server, 
  Database, 
  Layers, 
  CheckCircle2, 
  Zap, 
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Globe,
  Repeat,
  TriangleAlert,
  Scale,
  Workflow
} from "lucide-react";

export function RecommendationDashboard() {
  const { recommendation, reset } = useCloudNestStore();

  if (!recommendation) return null;

  return (
    <div className="space-y-10 py-12 animate-in fade-in duration-700 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <Badge variant="outline" className="text-secondary border-secondary/20 bg-secondary/5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
            Audit Complete
          </Badge>
          <h1 className="font-headline text-4xl font-bold tracking-tighter">
            Strategy for <span className="text-primary">{recommendation.project_name}</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-3xl leading-relaxed">
            {recommendation.summary}
          </p>
        </div>
        <Button 
          variant="outline" 
          className="rounded-2xl border-white/10 h-14 px-8 bg-white/5 hover:bg-white/10" 
          onClick={reset}
        >
          <RotateCcw className="w-4 h-4 mr-2" /> New Strategy
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Main Recommendation Card */}
        <div className="md:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <GlassCard className="p-8 rounded-[2rem] bg-[#0D0D14] border-white/5 shadow-2xl overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-3xl -z-10 group-hover:bg-primary/20 transition-all" />
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <Cloud className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Provider</span>
            </div>
            <div className="text-4xl font-bold mb-4 tracking-tighter">{recommendation.recommendation.cloud_provider}</div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {recommendation.recommendation.provider_reason}
            </p>
          </GlassCard>

          <GlassCard className="p-8 rounded-[2rem] bg-[#0D0D14] border-white/5 shadow-2xl group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 blur-3xl -z-10 group-hover:bg-secondary/20 transition-all" />
             <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-secondary/10 rounded-2xl text-secondary">
                <Cpu className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Compute</span>
            </div>
            <div className="text-2xl font-bold mb-2 tracking-tighter text-secondary">{recommendation.recommendation.primary_service}</div>
            <p className="text-xs text-muted-foreground leading-relaxed mb-4">
              {recommendation.recommendation.service_reason}
            </p>
            <Badge className="bg-white/5 text-white border-white/10 rounded-full px-3 py-1">
              {recommendation.recommendation.resource_type}
            </Badge>
          </GlassCard>

          <GlassCard className="md:col-span-2 p-8 rounded-[2rem] bg-[#0D0D14] border-white/5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <ResultItem icon={<Layers />} label="Pattern" value={recommendation.recommendation.architecture_pattern} />
              <ResultItem icon={<Database />} label="Database" value={recommendation.recommendation.database} />
              <ResultItem icon={<Server />} label="Storage" value={recommendation.recommendation.storage || "N/A"} />
              <ResultItem icon={<Globe />} label="CDN" value={recommendation.recommendation.cdn || "Global Edge"} />
            </div>
          </GlassCard>
        </div>

        {/* Cost Side Card */}
        <div className="md:col-span-4 space-y-6">
          <GlassCard className="p-8 rounded-[2rem] gradient-border">
            <div className="flex items-center justify-between mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Estimated Monthly</span>
              <Badge className="bg-secondary text-secondary-foreground font-bold">{recommendation.cost_estimate.cost_tier}</Badge>
            </div>
            <div className="text-5xl font-bold tracking-tighter mb-2 text-glow">
              {recommendation.cost_estimate.estimated_monthly_cost}
            </div>
            <p className="text-xs text-muted-foreground mb-8">Based on {recommendation.cost_estimate.monthly_traffic}</p>
            
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">Optimization Tips</span>
              {recommendation.cost_estimate.cost_saving_tips.map((tip, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl text-xs group hover:bg-white/10 transition-all">
                  <Zap className="w-4 h-4 text-secondary shrink-0" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-6 rounded-[2rem] bg-white/5 border-white/5">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="text-xs font-bold uppercase tracking-widest">Automation</span>
            </div>
            <div className="text-sm font-bold mb-1">{recommendation.recommendation.ci_cd || "Integrated Pipeline"}</div>
            <p className="text-[10px] text-muted-foreground">Streamlined for your current stage.</p>
          </GlassCard>
        </div>

        <div className="md:col-span-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GlassCard className="lg:col-span-2 p-8 rounded-[2rem] bg-[#0D0D14] border-white/5">
            <div className="flex items-center gap-3 mb-6">
              <Workflow className="w-6 h-6 text-secondary" />
              <h3 className="text-xl font-bold tracking-tight">Workload Profile</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ResultItem icon={<Layers />} label="Hosting" value={recommendation.workload_profile.hosting_preference} />
              <ResultItem icon={<Cloud />} label="Scale" value={recommendation.workload_profile.scale_profile} />
              <ResultItem icon={<Cpu />} label="Operations" value={recommendation.workload_profile.operations_profile} />
              <ResultItem icon={<Database />} label="Data" value={recommendation.workload_profile.data_profile} />
            </div>
            <div className="mt-8">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block mb-3">Dominant Constraints</span>
              <div className="flex flex-wrap gap-2">
                {recommendation.workload_profile.dominant_constraints.map((constraint, index) => (
                  <Badge key={index} variant="outline" className="border-white/10 bg-white/5 text-white">
                    {constraint}
                  </Badge>
                ))}
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-8 rounded-[2rem] bg-[#0D0D14] border-white/5">
            <div className="flex items-center gap-3 mb-6">
              <Scale className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-bold tracking-tight">Provider Scorecard</h3>
            </div>
            <div className="space-y-4">
              {recommendation.provider_scorecard.map((entry) => (
                <div key={entry.provider} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-sm font-bold tracking-tight">{entry.provider}</span>
                    <Badge className={entry.verdict === 'Recommended' ? 'bg-primary text-white' : 'bg-white/10 text-white'}>
                      {entry.verdict} · {entry.score}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {entry.strengths[0] || 'No standout strength recorded.'}
                  </p>
                  {entry.concerns[0] && (
                    <p className="text-[11px] text-amber-200/80 leading-relaxed mt-2">
                      Watch-out: {entry.concerns[0]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Technical Rationale */}
        <div className="md:col-span-8">
          <GlassCard className="p-8 rounded-[2rem] bg-[#0D0D14] border-white/5">
            <div className="flex items-center gap-3 mb-6">
              <CheckCircle2 className="w-6 h-6 text-primary" />
              <h3 className="text-xl font-bold tracking-tight">Technical Rationale</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-loose whitespace-pre-line font-medium italic opacity-80">
              "{recommendation.decision_rationale}"
            </p>
          </GlassCard>
        </div>

        {/* Alternatives & Next Steps */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {recommendation.risks && recommendation.risks.length > 0 && (
            <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
              <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                <TriangleAlert className="w-4 h-4 text-amber-300" /> Delivery Risks
              </h4>
              <div className="space-y-3">
                {recommendation.risks.map((risk, index) => (
                  <div key={index} className="rounded-xl bg-white/5 p-3 text-[11px] text-muted-foreground leading-relaxed">
                    {risk}
                  </div>
                ))}
              </div>
            </div>
          )}

          {recommendation.alternatives && recommendation.alternatives.length > 0 && (
            <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
              <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                <Repeat className="w-4 h-4 text-secondary" /> Alternative Strategies
              </h4>
              <div className="space-y-3">
                {recommendation.alternatives.map((alt, i) => (
                  <div key={i} className="p-3 bg-white/5 rounded-xl space-y-1 hover:bg-white/10 transition-all">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{alt.provider}</span>
                      <span className="text-[10px] text-muted-foreground">·</span>
                      <span className="text-xs text-secondary font-medium">{alt.service}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{alt.trade_off}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recommendation.assumptions && recommendation.assumptions.length > 0 && (
            <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
              <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" /> Assumptions
              </h4>
              <div className="space-y-3">
                {recommendation.assumptions.map((assumption, index) => (
                  <div key={index} className="rounded-xl bg-white/5 p-3 text-[11px] text-muted-foreground leading-relaxed">
                    {assumption}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-primary" /> Roadmap
            </h4>
            <div className="space-y-3">
              {recommendation.next_steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-lg bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-xs leading-snug">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultItem({ icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="p-1.5 bg-white/5 rounded-lg">{icon}</div>
        <span className="text-[10px] uppercase font-bold tracking-widest">{label}</span>
      </div>
      <div className="text-sm font-bold tracking-tight pl-1">{value}</div>
    </div>
  )
}
