
"use client";

import { useState } from "react";
import { GlassCard } from "./GlassCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth, initiateEmailSignIn, initiateEmailSignUp, initiateAnonymousSignIn, initiateGoogleSignIn } from "@/firebase";
import { Zap, Mail, Lock, ArrowRight, UserCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function AuthPage() {
  const auth = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleError = (error: any) => {
    console.error("Auth error:", error);
    let message = "An unexpected error occurred. Please try again.";
    
    if (error.code === 'auth/operation-not-allowed') {
      message = "This sign-in method is not enabled in the Firebase Console.";
    } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
      message = "Invalid email or password.";
    } else if (error.code === 'auth/email-already-in-use') {
      message = "This email is already registered.";
    } else if (error.message) {
      message = error.message;
    }

    toast({
      variant: "destructive",
      title: "Authentication Failed",
      description: message,
    });
    setIsLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    try {
      await initiateEmailSignIn(auth, email, password);
    } catch (error) {
      handleError(error);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    try {
      await initiateEmailSignUp(auth, email, password);
    } catch (error) {
      handleError(error);
    }
  };

  const handleGuestSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    try {
      await initiateAnonymousSignIn(auth);
    } catch (error) {
      handleError(error);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    try {
      await initiateGoogleSignIn(auth);
    } catch (error) {
      handleError(error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="mb-12 text-center space-y-4 relative z-10">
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

      <GlassCard className="w-full max-w-md p-8 border-white/5 bg-[#0D0D14]/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl relative overflow-hidden z-10">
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
                    <input 
                      type="email" 
                      placeholder="name@example.com" 
                      className="h-14 w-full pl-12 bg-white/[0.03] border border-white/5 rounded-xl focus:ring-primary focus:outline-none text-white px-4"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      className="h-14 w-full pl-12 bg-white/[0.03] border border-white/5 rounded-xl focus:ring-primary focus:outline-none text-white px-4"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-14 rounded-2xl bg-primary text-white glow-primary hover:bg-primary/90 text-lg font-bold"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In"} <ArrowRight className="w-5 h-5 ml-2" />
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
                    <input 
                      type="email" 
                      placeholder="name@example.com" 
                      className="h-14 w-full pl-12 bg-white/[0.03] border border-white/5 rounded-xl focus:ring-primary focus:outline-none text-white px-4"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      type="password" 
                      placeholder="Create a password" 
                      className="h-14 w-full pl-12 bg-white/[0.03] border border-white/5 rounded-xl focus:ring-primary focus:outline-none text-white px-4"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-14 rounded-2xl bg-secondary text-secondary-foreground glow-secondary hover:opacity-90 text-lg font-bold"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"} <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-8 pt-8 border-t border-white/5 space-y-3">
          <Button 
            variant="ghost" 
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full h-14 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] gap-3 text-white font-bold"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Sign in with Google
          </Button>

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
