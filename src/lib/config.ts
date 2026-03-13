/**
 * Centralized application configuration.
 * All business logic constants live here for easy tuning and consistency.
 */
export const APP_CONFIG = {
  /** Owner email — gets unlimited credits, never deducted */
  ownerEmail: 'viyajith.bsamrat@gmail.com',
  credits: {
    /** Credits granted to new verified (non-anonymous) users */
    freeCreditsOnSignup: 15,
    /** Credits deducted per AI audit */
    costPerAudit: 5,
    /** Credits granted per Razorpay purchase */
    creditsPerPurchase: 10,
    /** Monthly free credit quota (resets every month) */
    monthlyFreeQuota: 15,
  },
  razorpay: {
    /** Price in INR paise (₹89 = 8900 paise) */
    amountPaise: 8900,
    currency: 'INR' as const,
    productName: '10 CloudNest Credits',
    productDescription: 'Fuel 2 more AI infrastructure audits',
  },
} as const;

/** Check if a given email is the app owner */
export function isOwner(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase() === APP_CONFIG.ownerEmail.toLowerCase();
}
