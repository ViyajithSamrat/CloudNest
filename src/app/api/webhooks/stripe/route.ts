import { NextResponse } from 'next/server';

// Stripe webhook has been replaced by Razorpay.
// See /api/payments/create-order and /api/payments/verify.
export async function POST() {
  return NextResponse.json({ error: 'Stripe webhook disabled. Use Razorpay.' }, { status: 410 });
}
