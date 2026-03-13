"use client";

import { useEffect } from "react";
import { Header } from "@/components/Header";
import { MultiStepForm } from "@/components/MultiStepForm";
import { RecommendationDashboard } from "@/components/RecommendationDashboard";
import { HistoryList } from "@/components/HistoryList";
import { AuthPage } from "@/components/AuthPage";
import RippleGrid from "@/components/RippleGrid";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { useUser } from "@/firebase";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const { view } = useCloudNestStore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  // Handle Stripe redirect query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    const canceled = params.get('canceled');

    if (success === 'true') {
      toast({
        title: 'Payment Successful!',
        description: 'Your credits will be added shortly.',
      });
      window.history.replaceState(null, '', '/');
    } else if (canceled === 'true') {
      toast({
        title: 'Payment Canceled',
        description: 'No charges were made. You can try again anytime.',
        variant: 'destructive',
      });
      window.history.replaceState(null, '', '/');
    }
  }, [toast]);

  if (isUserLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#050508]">
        <div className="absolute inset-0 z-0">
          <RippleGrid opacity={0.3} />
        </div>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary relative z-10" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative min-h-screen">
        <div className="absolute inset-0 z-0">
          <RippleGrid />
        </div>
        <div className="relative z-10">
          <AuthPage />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <RippleGrid opacity={0.4} gridRotation={10} />
      </div>
      
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        
        <main className="container mx-auto px-4 py-8 relative flex-grow">
          {view === 'form' && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="text-center mb-12 space-y-4">
                <h1 className="font-headline text-5xl font-extrabold tracking-tighter text-glow md:text-7xl">
                  Design Your <span className="text-primary">Cloud Nest</span>
                </h1>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto font-medium">
                  Stop over-engineering. Tell our AI your project details and get a tailored, 
                  cost-efficient cloud infrastructure plan in seconds.
                </p>
              </div>
              <MultiStepForm />
            </div>
          )}

          {view === 'dashboard' && <RecommendationDashboard />}
          
          {view === 'history' && <HistoryList />}
        </main>

        <footer className="mt-auto py-8 border-t border-white/5 bg-black/20 backdrop-blur-sm">
          <div className="container mx-auto px-4 text-center text-xs text-muted-foreground/40 font-bold uppercase tracking-widest">
            <p>© 2024 CloudNest Advisor. Powered by Genkit AI & Firebase Studio.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}