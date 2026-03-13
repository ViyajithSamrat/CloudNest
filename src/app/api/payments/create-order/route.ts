import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { APP_CONFIG } from '@/lib/config';

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export async function POST(request: NextRequest) {
  const razorpay = getRazorpayClient();
  if (!razorpay) {
    return NextResponse.json({ error: 'Razorpay not configured' }, { status: 500 });
  }

  let body: { userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const userId = body.userId;
  if (!userId || typeof userId !== 'string') {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  try {
    const order = await razorpay.orders.create({
      amount: APP_CONFIG.razorpay.amountPaise,
      currency: APP_CONFIG.razorpay.currency,
      receipt: `cr_${Date.now()}`,
      notes: {
        userId,
        type: 'credit_purchase',
        credits_amount: String(APP_CONFIG.credits.creditsPerPurchase),
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('Razorpay order creation failed:', err);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
