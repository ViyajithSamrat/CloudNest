
"use client";

import { Header } from "@/components/Header";
import { MultiStepForm } from "@/components/MultiStepForm";
import { RecommendationDashboard } from "@/components/RecommendationDashboard";
import { HistoryList } from "@/components/HistoryList";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";

export default function Home() {
  const { view } = useCloudNestStore();

  return (
    <div className="relative min-h-screen">
      {/* Background blobs for depth */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[35%] h-[35%] rounded-full bg-secondary/10 blur-[100px]" />
      </div>

      <Header />
      
      <main className="container mx-auto px-4 py-8 relative">
        {view === 'form' && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="text-center mb-12 space-y-4">
              <h1 className="font-headline text-5xl font-extrabold tracking-tighter text-glow md:text-6xl">
                Design Your <span className="text-primary">Cloud Nest</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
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

      <footer className="mt-auto py-8 border-t border-white/5">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground/50">
          <p>© 2024 CloudNest Advisor. Powered by Genkit AI & Firebase.</p>
        </div>
      </footer>
    </div>
  );
}
