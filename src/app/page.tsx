"use client";

import { useEffect } from "react";
import { Header } from "@/components/Header";
import { MultiStepForm } from "@/components/MultiStepForm";
import { RecommendationDashboard } from "@/components/RecommendationDashboard";
import { HistoryList } from "@/components/HistoryList";
import { GlassyBackground } from "@/components/GlassyBackground";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";
import { useAuth, initiateAnonymousSignIn, useUser } from "@/firebase";

export default function Home() {
  const { view } = useCloudNestStore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <GlassyBackground />
      
      <Header />
      
      <main className="container mx-auto px-4 py-8 relative flex-grow">
        {isUserLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary" />
          </div>
        ) : (
          <>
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
          </>
        )}
      </main>

      <footer className="mt-auto py-8 border-t border-white/5 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center text-xs text-muted-foreground/40 font-bold uppercase tracking-widest">
          <p>© 2024 CloudNest Advisor. Powered by Genkit AI & Firebase Studio.</p>
        </div>
      </footer>
    </div>
  );
}
