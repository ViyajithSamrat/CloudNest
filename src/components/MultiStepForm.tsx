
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
import { generateCloudRecommendation, type CloudNestInput } from "@/ai/flows/ai-cloud-recommendation-flow";
import { validateStepTechnicality } from "@/ai/flows/validate-step-flow";
import { ArrowRight, ArrowLeft, Loader2, Rocket, Code, Database, Users, ShieldCheck, AlertCircle, Coins } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_CONFIG, isOwner } from "@/lib/config";
import { useFirestore, useUser, setDocumentNonBlocking, updateDocumentNonBlocking, useDoc, useMemoFirebase } from "@/firebase";
import { doc, collection } from "firebase/firestore";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function MultiStepForm() {
  const { currentStep, setStep, formData, setFormData, setLoading, isLoading, setRecommendation, setView, setError, error, reset } = useCloudNestStore();
  const [isValidating, setIsValidating] = useState(false);
  const db = useFirestore();
  const { user } = useUser();

  const userProfileQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, "users", user.uid);
  }, [db, user]);

  const { data: profile } = useDoc(userProfileQuery);

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return !!(formData.project_name?.trim() && formData.project_description?.trim());
      case 2:
        return !!(formData.user_base && formData.monthly_budget);
      case 3:
        return !!(formData.tech_stack?.frontend?.trim() && 
                  formData.tech_stack?.backend?.trim() && 
                  formData.tech_stack?.database?.trim());
      case 4:
        return !!(formData.monthly_active_users && formData.traffic_pattern);
      default:
        return true;
    }
  };

  const handleNext = async () => {
    if (!isStepValid()) {
      setError("All fields in this step are mandatory.");
      return;
    }

    setError(null);

    if (currentStep === 1 || currentStep === 3) {
      setIsValidating(true);
      try {
        const validationResult = await validateStepTechnicality({
          step_type: currentStep === 1 ? 'description' : 'tech_stack',
          data: currentStep === 1 ? formData.project_description : formData.tech_stack,
        });

        if (!validationResult.is_valid) {
          setError(validationResult.rejection_reason || "The AI detected irrelevant technical data. Please check your inputs.");
          setIsValidating(false);
          return;
        }
      } catch (err) {
        console.error("Step validation failed", err);
      } finally {
        setIsValidating(false);
      }
    }

    setStep(currentStep + 1);
  };

  const handlePrev = () => {
    setError(null);
    setStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    if (!user || !profile) {
      setError("Please wait until authentication and profile sync are complete.");
      return;
    }

    const ownerBypass = isOwner(user.email);
    if (!ownerBypass && profile.credits < APP_CONFIG.credits.costPerAudit) {
      setError(`Insufficient credits. Generating a recommendation costs ${APP_CONFIG.credits.costPerAudit} credits. You have ${profile.credits} credits.`);
      return;
    }

    if (!isStepValid()) {
      setError("Please complete all fields before building your nest.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const normalizedFormData: CloudNestInput = {
        ...(formData as CloudNestInput),
        traffic_pattern: formData.traffic_pattern === 'unknown' ? 'predictable' : (formData.traffic_pattern || 'predictable'),
        monthly_data_transfer: formData.monthly_data_transfer || '<10GB',
        preferred_provider: formData.preferred_provider || 'no_preference',
      };

      const result = await generateCloudRecommendation(normalizedFormData);
      
      if (!result.is_valid_input) {
        setError(result.rejection_reason || "The AI detected irrelevant technical data. Please check your project details.");
        setLoading(false);
        return;
      }

      if (db) {
        // 1. Save Recommendation
        const recId = `${normalizedFormData.project_name}-${Date.now()}`;
        const docRef = doc(db, "users", user.uid, "recommendations", recId);
        const cloudRec = {
          id: recId,
          userId: user.uid,
          createdAt: new Date().toISOString(),
          inputProjectName: normalizedFormData.project_name,
          inputProjectDescription: normalizedFormData.project_description,
          inputUserBase: normalizedFormData.user_base,
          inputProjectStage: normalizedFormData.project_stage,
          inputTechStackFrontend: normalizedFormData.tech_stack?.frontend,
          inputTechStackBackend: normalizedFormData.tech_stack?.backend,
          inputTechStackDatabase: normalizedFormData.tech_stack?.database,
          inputRealTimeFeatures: !!normalizedFormData.real_time_features,
          inputFileStorageNeeded: !!normalizedFormData.file_storage_needed,
          inputMonthlyActiveUsers: normalizedFormData.monthly_active_users,
          inputMonthlyDataTransfer: normalizedFormData.monthly_data_transfer,
          inputTrafficPattern: normalizedFormData.traffic_pattern,
          inputPreferredProvider: normalizedFormData.preferred_provider,
          inputMonthlyBudget: normalizedFormData.monthly_budget,
          inputNeedsDevops: !!normalizedFormData.needs_devops,
          outputProjectName: result.project_name,
          outputSummary: result.summary,
          outputWorkloadProfile: result.workload_profile,
          outputRecommendationCloudProvider: result.recommendation.cloud_provider,
          outputRecommendationProviderReason: result.recommendation.provider_reason,
          outputRecommendationPrimaryService: result.recommendation.primary_service,
          outputRecommendationServiceReason: result.recommendation.service_reason,
          outputRecommendationArchitecturePattern: result.recommendation.architecture_pattern,
          outputRecommendationResourceType: result.recommendation.resource_type,
          outputRecommendationDatabase: result.recommendation.database,
          outputRecommendationStorage: result.recommendation.storage,
          outputRecommendationCdn: result.recommendation.cdn,
          outputRecommendationCiCd: result.recommendation.ci_cd,
          outputCostEstimateMonthlyTraffic: result.cost_estimate.monthly_traffic,
          outputCostEstimateEstimatedMonthlyCost: result.cost_estimate.estimated_monthly_cost,
          outputCostEstimateCostTier: result.cost_estimate.cost_tier,
          outputCostEstimateCostSavingTips: result.cost_estimate.cost_saving_tips,
          outputProviderScorecard: result.provider_scorecard,
          outputDecisionRationale: result.decision_rationale,
          outputAssumptions: result.assumptions,
          outputRisks: result.risks,
          outputNextSteps: result.next_steps,
          outputAlternatives: result.alternatives,
        };
        setDocumentNonBlocking(docRef, cloudRec, { merge: true });

        // 2. Deduct Credits (skip for owner)
        const userRef = doc(db, "users", user.uid);
        if (!ownerBypass) {
          updateDocumentNonBlocking(userRef, { 
            credits: profile.credits - APP_CONFIG.credits.costPerAudit,
            updatedAt: new Date().toISOString()
          });
        }

        // 3. Record Transaction
        const transactionRef = doc(collection(db, "users", user.uid, "creditTransactions"));
        setDocumentNonBlocking(transactionRef, {
          id: transactionRef.id,
          userId: user.uid,
          type: 'projectCost',
          amount: -APP_CONFIG.credits.costPerAudit,
          description: `AI Audit: ${normalizedFormData.project_name}`,
          recommendationId: recId,
          createdAt: new Date().toISOString()
        }, { merge: true });
      }

      setRecommendation(result);
      setView('dashboard');
    } catch (err: any) {
      const rawMessage = String(err?.message || "");
      const lowerMessage = rawMessage.toLowerCase();
      const isRateLimited =
        lowerMessage.includes('resource_exhausted') ||
        lowerMessage.includes('too many requests') ||
        lowerMessage.includes('quota exceeded') ||
        lowerMessage.includes('rate-limit') ||
        lowerMessage.includes('rate limit') ||
        lowerMessage.includes('429');

      if (isRateLimited) {
        const retryMatch = rawMessage.match(/retry in\s+([\d.]+)s/i);
        const retryText = retryMatch ? ` Please retry in about ${Math.ceil(Number(retryMatch[1]))} seconds.` : '';
        setError(`AI provider is temporarily rate-limited.${retryText} The app will continue using deterministic architecture scoring.`);
      } else {
        setError(err.message || "Failed to generate recommendation. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateNestedTech = (key: string, value: string) => {
    setFormData({
      tech_stack: {
        frontend: formData.tech_stack?.frontend || '',
        backend: formData.tech_stack?.backend || '',
        database: formData.tech_stack?.database || '',
        [key]: value
      }
    });
  };

  return (
    <div className="max-w-xl mx-auto py-12">
      <div className="mb-10 flex justify-center items-center gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center">
            <div className={cn(
              "w-2.5 h-2.5 rounded-full transition-all duration-500",
              currentStep === i ? "bg-primary w-8 ring-4 ring-primary/20" : 
              currentStep > i ? "bg-secondary" : "bg-white/10"
            )} />
          </div>
        ))}
        {(currentStep > 1 || formData.project_name?.trim()) && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={reset}
            className="ml-4 text-[10px] text-muted-foreground hover:text-destructive uppercase tracking-widest h-6 px-3"
          >
            Clear Draft
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6 bg-destructive/10 border-destructive/20 text-destructive rounded-2xl animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Action Required</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!error && currentStep === 1 && (
         <div className="mb-6 flex items-center justify-center gap-2 text-primary font-bold animate-pulse">
            <Coins className="w-5 h-5" />
            <span className="text-sm">
              {isOwner(user?.email) ? '\u221E Unlimited Credits (Owner)' : `Audit Cost: ${APP_CONFIG.credits.costPerAudit} Credits`}
            </span>
         </div>
      )}

      <GlassCard 
        className="border-white/5 bg-[#0D0D14]/80 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-2xl overflow-hidden relative"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] -z-10" />
        
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary glow-primary">
            {currentStep === 1 ? <Rocket className="w-6 h-6" /> :
             currentStep === 2 ? <Users className="w-6 h-6" /> :
             currentStep === 3 ? <Code className="w-6 h-6" /> :
             <Database className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {currentStep === 1 ? "Project Identity" :
               currentStep === 2 ? "Scale & Ambition" :
               currentStep === 3 ? "Tech Stack" :
               "Infrastructure Detail"}
            </h2>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold mt-1">
              Step {currentStep} of 4 (Required)
            </p>
          </div>
        </div>

        <div className="space-y-8 min-h-[320px]">
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Project Name *</Label>
                <Input 
                  placeholder="Enter project name..." 
                  value={formData.project_name}
                  onChange={(e) => setFormData({ project_name: e.target.value })}
                  className="h-14 bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary focus:border-primary px-5"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Brief Description *</Label>
                <Textarea 
                  placeholder="Describe your vision clearly so AI can analyze it..." 
                  className="min-h-[140px] bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary focus:border-primary p-5 resize-none"
                  value={formData.project_description}
                  onChange={(e) => setFormData({ project_description: e.target.value })}
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">User Base *</Label>
                  <Select 
                    value={formData.user_base} 
                    onValueChange={(v) => setFormData({ user_base: v as any })}
                  >
                    <SelectTrigger className="h-14 bg-white/[0.03] border-white/5 rounded-xl px-5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">Personal Portfolio / Tool</SelectItem>
                      <SelectItem value="startup">Startup MVP / Growing App</SelectItem>
                      <SelectItem value="enterprise">Large Scale Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Budget Target *</Label>
                  <Select 
                    value={formData.monthly_budget} 
                    onValueChange={(v) => setFormData({ monthly_budget: v as any })}
                  >
                    <SelectTrigger className="h-14 bg-white/[0.03] border-white/5 rounded-xl px-5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free_tier">Free Tier Only</SelectItem>
                      <SelectItem value="less_than_20">Low (&lt;$20)</SelectItem>
                      <SelectItem value="20_100">Standard ($20-$100)</SelectItem>
                      <SelectItem value="100_plus">Enterprise ($100+)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Frontend Framework *</Label>
                <Input 
                  placeholder="e.g. Next.js, React, Vue" 
                  value={formData.tech_stack?.frontend}
                  onChange={(e) => updateNestedTech('frontend', e.target.value)}
                  className="h-14 bg-white/[0.03] border-white/5 rounded-xl px-5"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Backend Runtime *</Label>
                <Input 
                  placeholder="e.g. Node.js, Go, Python" 
                  value={formData.tech_stack?.backend}
                  onChange={(e) => updateNestedTech('backend', e.target.value)}
                  className="h-14 bg-white/[0.03] border-white/5 rounded-xl px-5"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Database Solution *</Label>
                <Input 
                  placeholder="e.g. PostgreSQL, MongoDB, Firestore" 
                  value={formData.tech_stack?.database}
                  onChange={(e) => updateNestedTech('database', e.target.value)}
                  className="h-14 bg-white/[0.03] border-white/5 rounded-xl px-5"
                />
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Scale (MAU) *</Label>
                  <Select value={formData.monthly_active_users} onValueChange={(v) => setFormData({ monthly_active_users: v as any })}>
                    <SelectTrigger className="bg-white/[0.03] border-white/5 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="<1K">&lt;1K</SelectItem>
                      <SelectItem value="1K-10K">1K-10K</SelectItem>
                      <SelectItem value="10K-100K">10K-100K</SelectItem>
                      <SelectItem value="100K+">100K+</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Traffic Pattern *</Label>
                  <Select value={formData.traffic_pattern === 'unknown' ? 'predictable' : formData.traffic_pattern} onValueChange={(v) => setFormData({ traffic_pattern: v as any })}>
                    <SelectTrigger className="bg-white/[0.03] border-white/5 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="predictable">Predictable</SelectItem>
                      <SelectItem value="bursty">Spiky / Viral</SelectItem>
                      <SelectItem value="consistent">Consistent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Monthly Data Transfer *</Label>
                  <Select value={formData.monthly_data_transfer} onValueChange={(v) => setFormData({ monthly_data_transfer: v as any })}>
                    <SelectTrigger className="bg-white/[0.03] border-white/5 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="<10GB">&lt;10GB</SelectItem>
                      <SelectItem value="10-100GB">10GB-100GB</SelectItem>
                      <SelectItem value="100GB+">100GB+</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Preferred Cloud</Label>
                  <Select value={formData.preferred_provider} onValueChange={(v) => setFormData({ preferred_provider: v as any })}>
                    <SelectTrigger className="bg-white/[0.03] border-white/5 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no_preference">No Preference</SelectItem>
                      <SelectItem value="AWS">AWS</SelectItem>
                      <SelectItem value="GCP">GCP</SelectItem>
                      <SelectItem value="Azure">Azure</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <FeatureToggle 
                  label="Real-time Engine" 
                  checked={!!formData.real_time_features} 
                  onChange={() => setFormData({ real_time_features: !formData.real_time_features })} 
                />
                <FeatureToggle 
                  label="Large File Storage" 
                  checked={!!formData.file_storage_needed} 
                  onChange={() => setFormData({ file_storage_needed: !formData.file_storage_needed })} 
                />
                <FeatureToggle 
                  label="Automated DevOps" 
                  checked={!!formData.needs_devops} 
                  onChange={() => setFormData({ needs_devops: !formData.needs_devops })} 
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-12">
          {currentStep > 1 && (
            <Button 
              variant="outline" 
              onClick={handlePrev} 
              disabled={isValidating}
              className="flex-1 h-14 rounded-2xl border-white/5 bg-white/[0.03] hover:bg-white/[0.08]"
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
          )}

          {currentStep < 4 ? (
            <Button 
              onClick={handleNext} 
              disabled={!isStepValid() || isValidating}
              className={cn(
                "flex-[2] h-14 rounded-2xl text-white text-lg font-bold transition-all",
                isStepValid() ? "bg-primary glow-primary hover:bg-primary/90" : "bg-white/5 text-muted-foreground cursor-not-allowed opacity-50"
              )}
            >
              {isValidating ? (
                <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Validating...</>
              ) : (
                <>Next Step <ArrowRight className="w-5 h-5 ml-2" /></>
              )}
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              disabled={isLoading || !isStepValid()} 
              className={cn(
                "flex-[2] h-14 rounded-2xl text-white text-lg font-bold transition-all",
                isStepValid() ? "bg-gradient-to-r from-primary to-secondary glow-primary hover:opacity-90" : "bg-white/5 text-muted-foreground cursor-not-allowed opacity-50"
              )}
            >
              {isLoading ? (
                <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Auditing...</>
              ) : (
                <><ShieldCheck className="w-5 h-5 mr-2" /> Build Nest</>
              )}
            </Button>
          )}
        </div>
      </GlassCard>
    </div>
  );
}

function FeatureToggle({ label, checked, onChange }: { label: string, checked: boolean, onChange: () => void }) {
  return (
    <div 
      className={cn(
        "flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer",
        checked ? "bg-primary/10 border-primary/40 text-primary" : "bg-white/[0.03] border-white/5 text-muted-foreground hover:bg-white/[0.05]"
      )}
      onClick={onChange}
    >
      <span className="text-sm font-bold tracking-tight">{label}</span>
      <Checkbox checked={checked} className={cn("rounded-full border-2", checked ? "border-primary bg-primary" : "border-white/10")} />
    </div>
  );
}
