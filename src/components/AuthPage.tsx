
"use client";

import { useState } from "react";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, initiateEmailSignIn, initiateEmailSignUp, initiateAnonymousSignIn } from "@/firebase";
import { Zap, Mail, Lock, ArrowRight, UserCircle } from "lucide-react";

export function AuthPage() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    initiateEmailSignIn(auth, email, password);
    // Success is handled by useUser hook in the parent page
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    initiateEmailSignUp(auth, email, password);
  };

  const handleGuestSignIn = () => {
    if (!auth) return;
    setIsLoading(true);
    initiateAnonymousSignIn(auth);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="mb-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center glow-primary mx-auto mb-6">
          <Zap className="text-white w-8 h-8 fill-white" />
        </div>
        <h1 className="font-headline text-4xl font-bold tracking-tighter text-glow">
          Welcome to <span className="text-primary">CloudNest</span>
        </h1>
        <p className="text-muted-foreground max-w-sm mx-auto">
          Intelligent infrastructure strategies for modern engineering teams.
        </p>
      </div>

      <GlassCard className="w-full max-w-md p-8 border-white/5 bg-[#0D0D14]/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] -z-10" />
        
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8 bg-white/5 p-1 rounded-xl">
            <TabsTrigger value="login" className="rounded-lg">Login</TabsTrigger>
            <TabsTrigger value="signup" className="rounded-lg">Join</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleSignIn} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="email" 
                      placeholder="name@example.com" 
                      className="h-14 pl-12 bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="password" 
                      placeholder="••••••••" 
                      className="h-14 pl-12 bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-14 rounded-2xl bg-primary text-white glow-primary hover:bg-primary/90 text-lg font-bold"
              >
                Sign In <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignUp} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="email" 
                      placeholder="name@example.com" 
                      className="h-14 pl-12 bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="password" 
                      placeholder="Create a password" 
                      className="h-14 pl-12 bg-white/[0.03] border-white/5 rounded-xl focus:ring-primary"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-14 rounded-2xl bg-secondary text-secondary-foreground glow-secondary hover:opacity-90 text-lg font-bold"
              >
                Create Account <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
          <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest font-bold">Or continue without account</p>
          <Button 
            variant="ghost" 
            onClick={handleGuestSignIn}
            disabled={isLoading}
            className="w-full h-14 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] gap-3 text-muted-foreground hover:text-white"
          >
            <UserCircle className="w-5 h-5" />
            Continue as Guest
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
