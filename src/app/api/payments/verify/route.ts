import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { APP_CONFIG } from '@/lib/config';

export async function POST(request: NextRequest) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json({ error: 'Razorpay not configured' }, { status: 500 });
  }

  let body: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
    userId?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !userId) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Verify Razorpay signature
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    console.error('Razorpay signature mismatch');
    return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
  }

  // Signature valid — grant credits
  const creditsAmount = APP_CONFIG.credits.creditsPerPurchase;

  try {
    const userRef = adminDb.doc(`users/${userId}`);
    const transactionRef = adminDb.collection(`users/${userId}/creditTransactions`).doc();

    const batch = adminDb.batch();

    batch.update(userRef, {
      credits: FieldValue.increment(creditsAmount),
      purchasedCredits: FieldValue.increment(creditsAmount),
      updatedAt: new Date().toISOString(),
    });

    batch.set(transactionRef, {
      id: transactionRef.id,
      userId,
      type: 'purchase',
      amount: creditsAmount,
      description: `Purchased ${creditsAmount} credits via Razorpay`,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      createdAt: new Date().toISOString(),
    });

    await batch.commit();

    return NextResponse.json({ success: true, creditsAdded: creditsAmount });
  } catch (err) {
    console.error('Failed to grant credits:', err);
    return NextResponse.json({ error: 'Failed to process payment' }, { status: 500 });
  }
}
