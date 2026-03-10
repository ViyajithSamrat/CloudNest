"use client";

import { useState } from "react";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { GlassCard } from "./GlassCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { generateCloudRecommendation } from "@/ai/flows/ai-cloud-recommendation-flow";
import { ArrowRight, ArrowLeft, Loader2, Rocket, Code, Database, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function MultiStepForm() {
  const { currentStep, setStep, formData, setFormData, setLoading, isLoading, setRecommendation, setView, setError } = useCloudNestStore();

  const handleNext = () => setStep(currentStep + 1);
  const handlePrev = () => setStep(currentStep - 1);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateCloudRecommendation(formData as any);
      setRecommendation(result);
      setView('dashboard');
    } catch (err: any) {
      setError(err.message || "Failed to generate recommendation. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateNestedTech = (key: string, value: string) => {
    setFormData({
      tech_stack: {
        ...formData.tech_stack,
        [key]: value
      } as any
    });
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="mb-8 flex justify-between items-center px-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
              currentStep >= i ? "bg-primary text-white" : "bg-white/10 text-muted-foreground"
            )}>
              {i}
            </div>
            {i < 4 && (
              <div className={cn(
                "h-[2px] flex-1 mx-2",
                currentStep > i ? "bg-primary" : "bg-white/10"
              )} />
            )}
          </div>
        ))}
      </div>

      <GlassCard 
        className="min-h-[400px] flex flex-col"
        title={
          currentStep === 1 ? "Project Identity" :
          currentStep === 2 ? "Scale & Ambition" :
          currentStep === 3 ? "Tech Stack" :
          "Infrastructure Needs"
        }
        subtitle={
          currentStep === 1 ? "Tell us what you're building" :
          currentStep === 2 ? "Who is it for and how big will it be?" :
          currentStep === 3 ? "The tools powering your application" :
          "Final details for a precise recommendation"
        }
        icon={
          currentStep === 1 ? <Rocket /> :
          currentStep === 2 ? <Users /> :
          currentStep === 3 ? <Code /> :
          <Database />
        }
      >
        <div className="space-y-6 flex-1 mt-4">
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="space-y-2">
                <Label>Project Name</Label>
                <Input 
                  placeholder="e.g. MySaaS Project" 
                  value={formData.project_name}
                  onChange={(e) => setFormData({ project_name: e.target.value })}
                  className="bg-white/5 border-white/10 focus:border-primary"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  placeholder="What does your project do? What problem does it solve?" 
                  className="min-h-[120px] bg-white/5 border-white/10 focus:border-primary"
                  value={formData.project_description}
                  onChange={(e) => setFormData({ project_description: e.target.value })}
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>User Base</Label>
                  <Select 
                    value={formData.user_base} 
                    onValueChange={(v) => setFormData({ user_base: v as any })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">Personal</SelectItem>
                      <SelectItem value="startup">Startup</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Project Stage</Label>
                  <Select 
                    value={formData.project_stage} 
                    onValueChange={(v) => setFormData({ project_stage: v as any })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="idea">Idea</SelectItem>
                      <SelectItem value="mvp">MVP</SelectItem>
                      <SelectItem value="production">Production</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Monthly Budget</Label>
                <Select 
                  value={formData.monthly_budget} 
                  onValueChange={(v) => setFormData({ monthly_budget: v as any })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free_tier">Free Tier Only</SelectItem>
                    <SelectItem value="&lt;$20">Low (&lt;$20)</SelectItem>
                    <SelectItem value="$20-$100">Mid ($20-$100)</SelectItem>
                    <SelectItem value="$100+">High ($100+)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="space-y-2">
                <Label>Frontend Framework</Label>
                <Input 
                  placeholder="e.g. Next.js, React, Vue" 
                  value={formData.tech_stack?.frontend}
                  onChange={(e) => updateNestedTech('frontend', e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-primary"
                />
              </div>
              <div className="space-y-2">
                <Label>Backend Language/Framework</Label>
                <Input 
                  placeholder="e.g. Node.js, Python FastAPI, Go" 
                  value={formData.tech_stack?.backend}
                  onChange={(e) => updateNestedTech('backend', e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-primary"
                />
              </div>
              <div className="space-y-2">
                <Label>Preferred Database</Label>
                <Input 
                  placeholder="e.g. PostgreSQL, MongoDB, Firestore" 
                  value={formData.tech_stack?.database}
                  onChange={(e) => updateNestedTech('database', e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-primary"
                />
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Expected Users (MAU)</Label>
                  <Select 
                    value={formData.monthly_active_users} 
                    onValueChange={(v) => setFormData({ monthly_active_users: v as any })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="<1K">&lt;1K</SelectItem>
                      <SelectItem value="1K-10K">1K-10K</SelectItem>
                      <SelectItem value="10K-100K">10K-100K</SelectItem>
                      <SelectItem value="100K+">100K+</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Traffic Pattern</Label>
                  <Select 
                    value={formData.traffic_pattern} 
                    onValueChange={(v) => setFormData({ traffic_pattern: v as any })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unknown">Stable</SelectItem>
                      <SelectItem value="bursty">Spiky (Bursty)</SelectItem>
                      <SelectItem value="consistent">Consistent Growth</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center space-x-2 bg-white/5 p-3 rounded-lg border border-white/5 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setFormData({ real_time_features: !formData.real_time_features })}>
                  <Checkbox id="realtime" checked={formData.real_time_features} />
                  <Label htmlFor="realtime" className="cursor-pointer">Real-time features (WebSockets, Subscriptions)</Label>
                </div>
                <div className="flex items-center space-x-2 bg-white/5 p-3 rounded-lg border border-white/5 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setFormData({ file_storage_needed: !formData.file_storage_needed })}>
                  <Checkbox id="storage" checked={formData.file_storage_needed} />
                  <Label htmlFor="storage" className="cursor-pointer">User File Storage (Images, Docs)</Label>
                </div>
                <div className="flex items-center space-x-2 bg-white/5 p-3 rounded-lg border border-white/5 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setFormData({ needs_devops: !formData.needs_devops })}>
                  <Checkbox id="devops" checked={formData.needs_devops} />
                  <Label htmlFor="devops" className="cursor-pointer">Needs CI/CD & DevOps Automation</Label>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center mt-8 pt-6 border-t border-white/10">
          {currentStep > 1 ? (
            <Button variant="ghost" onClick={handlePrev} className="gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
          ) : <div />}

          {currentStep < 4 ? (
            <Button onClick={handleNext} className="gap-2 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 px-8">
              Continue <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              disabled={isLoading || !formData.project_name} 
              className="gap-2 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 px-8"
            >
              {isLoading ? (
                <>Analyzing <Loader2 className="w-4 h-4 animate-spin" /></>
              ) : (
                <>Generate Recommendation <Rocket className="w-4 h-4" /></>
              )}
            </Button>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
