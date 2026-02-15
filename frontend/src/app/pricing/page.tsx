'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { paymentApi } from '@/services/api';
import { useUserStore } from '@/store/userStore';
import { Loader2, Check, ArrowLeft, Sparkles } from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  credits: number;
}

export default function PricingPage() {
  const router = useRouter();
  const { user } = useUserStore();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const response = await paymentApi.getPlans() as any;
      setPlans(response.data || []);
    } catch (err) {
      console.error('Failed to load plans:', err);
      setError('加载定价方案失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (planId: string) => {
    if (!user) {
      router.push('/login?redirect=/pricing');
      return;
    }

    try {
      setProcessingPlan(planId);
      setError(null);

      const response = await paymentApi.createPayment({ planType: planId }) as any;

      if (response.data.checkoutUrl) {
        // Redirect to Stripe checkout
        window.location.href = response.data.checkoutUrl;
      } else if (response.data.message?.includes('Mock')) {
        // Development mode - mock payment succeeded
        router.push('/generate?payment=success');
      }
    } catch (err: any) {
      setError(err.error?.message || '支付创建失败，请重试');
    } finally {
      setProcessingPlan(null);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(price);
  };

  const getCreditsText = (credits: number) => {
    if (credits === -1) return '无限次';
    return `${credits}次`;
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </Link>
        <Link href="/generate" className="btn-secondary">
          开始生成
        </Link>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">选择你的方案</h1>
          <p className="text-xl text-gray-600">
            灵活的定价，按需付费
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-center">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`card p-6 relative ${
                  plan.id === 'pack_5' ? 'border-2 border-primary-500' : ''
                }`}
              >
                {plan.id === 'pack_5' && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-500 text-white text-sm px-3 py-1 rounded-full">
                    最受欢迎
                  </span>
                )}

                <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{plan.description}</p>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    {formatPrice(plan.price, plan.currency)}
                  </span>
                </div>

                <ul className="text-gray-600 space-y-2 mb-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    {getCreditsText(plan.credits)}生成
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    所有风格可选
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    高清图片下载
                  </li>
                  {plan.credits === -1 && (
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500" />
                      优先处理队列
                    </li>
                  )}
                </ul>

                <button
                  onClick={() => handlePurchase(plan.id)}
                  disabled={processingPlan !== null}
                  className={`w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition ${
                    plan.id === 'pack_5'
                      ? 'btn-primary'
                      : 'btn-secondary'
                  }`}
                >
                  {processingPlan === plan.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      处理中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      立即购买
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>支持多种支付方式：信用卡、借记卡</p>
          <p className="mt-2">如有问题请联系客服</p>
        </div>
      </div>
    </main>
  );
}
