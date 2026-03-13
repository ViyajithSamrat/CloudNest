"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  User,
  CreditCard,
  Sparkles,
  Shield,
  Crown,
  IndianRupee,
  LogOut,
  Coins,
  Calendar,
  Zap,
} from "lucide-react";
import { APP_CONFIG, isOwner } from "@/lib/config";
import { useUser, useAuth, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useCloudNestStore } from "@/lib/store/useCloudNestStore";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface SettingsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsPanel({ open, onOpenChange }: SettingsPanelProps) {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  const { reset } = useCloudNestStore();
  const [isPaying, setIsPaying] = useState(false);

  const userProfileQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, "users", user.uid);
  }, [db, user]);

  const { data: profile } = useDoc(userProfileQuery);

  const ownerMode = isOwner(user?.email);

  const handlePurchase = async () => {
    if (!user) return;
    setIsPaying(true);
    try {
      // 1. Create order on server
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create order");
      }

      const { orderId, amount, currency, keyId } = await res.json();

      // 2. Open Razorpay checkout modal
      const options = {
        key: keyId,
        amount,
        currency,
        name: "CloudNest AI",
        description: APP_CONFIG.razorpay.productDescription,
        order_id: orderId,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          // 3. Verify on server
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                userId: user.uid,
              }),
            });

            if (verifyRes.ok) {
              toast({
                title: "Payment Successful!",
                description: `${APP_CONFIG.credits.creditsPerPurchase} credits added to your account.`,
              });
            } else {
              toast({
                title: "Verification Failed",
                description: "Payment received but credit grant failed. Contact support.",
                variant: "destructive",
              });
            }
          } catch {
            toast({
              title: "Verification Error",
              description: "Could not verify payment. Contact support.",
              variant: "destructive",
            });
          }
          setIsPaying(false);
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
          },
        },
        prefill: {
          email: user.email || undefined,
          name: user.displayName || undefined,
        },
        theme: {
          color: "#6D28D9",
        },
      };

      if (typeof window.Razorpay === "undefined") {
        toast({
          title: "Loading Payment",
          description: "Razorpay is still loading. Please try again in a moment.",
          variant: "destructive",
        });
        setIsPaying(false);
        return;
      }

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", () => {
        toast({
          title: "Payment Failed",
          description: "Your payment was not completed. Please try again.",
          variant: "destructive",
        });
        setIsPaying(false);
      });
      rzp.open();
    } catch (err: any) {
      toast({
        title: "Payment Error",
        description: err.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
      setIsPaying(false);
    }
  };

  const handleSignOut = () => {
    if (auth) {
      auth.signOut();
      reset();
      onOpenChange(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-[#0A0A12] border-l border-white/5 text-white w-[380px] sm:w-[420px] overflow-y-auto">
        <SheetHeader className="pb-6">
          <SheetTitle className="text-white font-headline text-2xl tracking-tight flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Settings
          </SheetTitle>
        </SheetHeader>

        {/* Profile Section */}
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary/30 to-secondary/30 flex items-center justify-center">
                {ownerMode ? <Crown className="w-6 h-6 text-yellow-400" /> : <User className="w-6 h-6 text-primary" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">
                  {user?.displayName || user?.email?.split("@")[0] || "Guest"}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {user?.email || "Anonymous Account"}
                </p>
              </div>
              {ownerMode && (
                <Badge className="bg-yellow-400/10 text-yellow-400 border-yellow-400/20 text-[10px]">
                  OWNER
                </Badge>
              )}
            </div>

            {user?.isAnonymous && (
              <p className="text-[10px] text-muted-foreground mt-2 bg-destructive/10 p-2 rounded-lg border border-destructive/20">
                Guest accounts have limited access. Sign in with email or Google for full features.
              </p>
            )}
          </div>

          <Separator className="bg-white/5" />

          {/* Credits Section */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              Credits
            </h3>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Balance</span>
                <span className="text-2xl font-bold text-primary">
                  {ownerMode ? "∞" : profile?.credits ?? "..."}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Coins className="w-3 h-3" /> Cost per audit
                </span>
                <span>{APP_CONFIG.credits.costPerAudit} credits</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Monthly free quota
                </span>
                <span>{APP_CONFIG.credits.monthlyFreeQuota} credits</span>
              </div>
              {ownerMode && (
                <div className="text-[11px] text-yellow-400 bg-yellow-400/5 p-2 rounded-lg border border-yellow-400/10 flex items-center gap-1.5">
                  <Shield className="w-3 h-3" />
                  Owner account — unlimited credits, no deductions
                </div>
              )}
            </div>
          </div>

          {/* Buy Credits Section (hidden for owner) */}
          {!ownerMode && !user?.isAnonymous && (
            <>
              <Separator className="bg-white/5" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5" />
                  Buy Credits
                </h3>

                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Get <span className="text-white font-bold">{APP_CONFIG.credits.creditsPerPurchase} credits</span> for just{" "}
                    <span className="text-primary font-bold">₹89</span>
                  </p>

                  <div className="flex items-center justify-center gap-2 py-2 rounded-xl bg-primary/5 border border-primary/10 text-sm text-primary font-bold">
                    <IndianRupee className="w-4 h-4" />
                    Powered by Razorpay (INR)
                  </div>

                  <Button
                    onClick={handlePurchase}
                    disabled={isPaying}
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-sm glow-primary hover:opacity-90 transition-all"
                  >
                    {isPaying ? (
                      <>Processing...</>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Pay ₹89 — Get {APP_CONFIG.credits.creditsPerPurchase} Credits
                      </>
                    )}
                  </Button>

                  <p className="text-[10px] text-center text-muted-foreground">
                    Secure payment via Razorpay. Credits added instantly.
                  </p>
                </div>
              </div>
            </>
          )}

          <Separator className="bg-white/5" />

          {/* App Info */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
              About
            </h3>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 text-[11px] text-muted-foreground">
              <div className="flex justify-between">
                <span>App</span>
                <span className="text-white font-bold">CloudNest AI</span>
              </div>
              <div className="flex justify-between">
                <span>Version</span>
                <span>1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span>AI Model</span>
                <span>Gemini 2.5 Flash</span>
              </div>
              <div className="flex justify-between">
                <span>Free Credits / Month</span>
                <span>{APP_CONFIG.credits.monthlyFreeQuota}</span>
              </div>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* Sign Out */}
          <Button
            onClick={handleSignOut}
            variant="outline"
            className="w-full h-12 rounded-xl border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10 font-bold"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>

          <div className="h-4" />
        </div>
      </SheetContent>
    </Sheet>
  );
}
