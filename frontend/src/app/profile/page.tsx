'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { userApi, generationApi, paymentApi } from '@/services/api';
import { useUserStore } from '@/store/userStore';
import { ArrowLeft, Loader2, History, CreditCard, User } from 'lucide-react';

interface Generation {
  id: string;
  type: string;
  prompt: string;
  resultUrl: string;
  status: string;
  createdAt: string;
}

interface Order {
  id: string;
  orderNo: string;
  amount: string;
  currency: string;
  status: string;
  planType: string;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, quota, logout } = useUserStore();

  const [activeTab, setActiveTab] = useState<'history' | 'orders' | 'profile'>('history');
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    loadData();
  }, [user, activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'history') {
        const response = await generationApi.getHistory() as any;
        setGenerations(response.data?.generations || []);
      } else if (activeTab === 'orders') {
        const response = await paymentApi.getOrders() as any;
        setOrders(response.data?.orders || []);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (!user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <Link href="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </Link>
        <button
          onClick={handleLogout}
          className="text-gray-600 hover:text-gray-800"
        >
          退出登录
        </button>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* User Info Card */}
        <div className="card p-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center text-2xl">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                '👤'
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold">{user.nickname}</h2>
              <p className="text-gray-500">{user.email}</p>
            </div>
            <div className="ml-auto text-right">
              <div className="text-sm text-gray-500">剩余次数</div>
              <div className="text-2xl font-bold text-primary-600">
                {quota?.remaining === -1 ? '∞' : quota?.remaining || 0}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'history'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <History className="w-4 h-4" />
            生成历史
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'orders'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            订单记录
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'profile'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <User className="w-4 h-4" />
            个人资料
          </button>
        </div>

        {/* Content */}
        <div className="card p-6">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
            </div>
          ) : activeTab === 'history' ? (
            generations.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                暂无生成记录
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {generations.map((gen) => (
                  <div key={gen.id} className="border rounded-lg overflow-hidden">
                    <div className="aspect-square bg-gray-100">
                      {gen.resultUrl && (
                        <img src={gen.resultUrl} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600 truncate">{gen.prompt}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(gen.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeTab === 'orders' ? (
            orders.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                暂无订单记录
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-medium">{order.planType === 'single' ? '单次生成' : '无限订阅'}</div>
                      <div className="text-sm text-gray-500">{order.orderNo}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        {order.currency === 'USD' ? '$' : ''}{order.amount}
                      </div>
                      <div className={`text-sm ${
                        order.status === 'paid' ? 'text-green-600' : 'text-gray-500'
                      }`}>
                        {order.status === 'paid' ? '已支付' : order.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">昵称</label>
                <input
                  type="text"
                  defaultValue={user.nickname}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="input-field bg-gray-50"
                />
              </div>
              <button className="btn-primary">保存修改</button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
