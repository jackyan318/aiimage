'use client';

import Link from 'next/link';
import { useUserStore } from '@/store/userStore';

export default function Home() {
  const { user, quota } = useUserStore();

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🎨</span>
          <span className="text-xl font-bold text-gray-800">AI Generator</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link href="/generate" className="text-gray-600 hover:text-primary-600 transition">
            生成
          </Link>
          <Link href="/templates" className="text-gray-600 hover:text-primary-600 transition">
            模板
          </Link>
          {user ? (
            <Link href="/profile" className="btn-primary">
              {quota?.remaining === -1 ? '∞' : quota?.remaining || 0} 次
            </Link>
          ) : (
            <Link href="/login" className="btn-primary">
              登录
            </Link>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
          AI 头像 & 表情包生成器
        </h1>
        <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
          用AI创造独一无二的头像和表情包，简单描述即可生成
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/generate?type=avatar"
            className="bg-primary-600 hover:bg-primary-700 text-white font-semibold py-4 px-8 rounded-xl text-lg transition-all duration-200 hover:scale-105"
          >
            🖼️ 生成头像
          </Link>
          <Link
            href="/generate?type=meme"
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 px-8 rounded-xl text-lg transition-all duration-200 hover:scale-105"
          >
            😄 生成表情包
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-xl font-semibold mb-2">快速生成</h3>
            <p className="text-gray-600">
              10秒内生成高质量图像，基于Stable Diffusion
            </p>
          </div>
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">🎭</div>
            <h3 className="text-xl font-semibold mb-2">多种风格</h3>
            <p className="text-gray-600">
              卡通、写实、动漫、像素等多种风格任选
            </p>
          </div>
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">🇨🇳</div>
            <h3 className="text-xl font-semibold mb-2">中文Meme</h3>
            <p className="text-gray-600">
              支持中文文字的表情包模板，更接地气
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">定价方案</h2>
        <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
          <div className="card p-8">
            <h3 className="text-xl font-semibold mb-2">单次生成</h3>
            <div className="text-4xl font-bold text-primary-600 mb-4">$0.99</div>
            <p className="text-gray-600 mb-6">每次生成</p>
            <ul className="text-gray-600 space-y-2 mb-6">
              <li>✓ 高质量图像</li>
              <li>✓ 所有风格可选</li>
              <li>✓ 下载高清原图</li>
            </ul>
            <button className="btn-secondary w-full">选择</button>
          </div>
          <div className="card p-8 border-2 border-primary-500 relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-500 text-white text-sm px-3 py-1 rounded-full">
              推荐
            </span>
            <h3 className="text-xl font-semibold mb-2">无限订阅</h3>
            <div className="text-4xl font-bold text-primary-600 mb-4">$9.99<span className="text-lg font-normal">/月</span></div>
            <p className="text-gray-600 mb-6">无限次生成</p>
            <ul className="text-gray-600 space-y-2 mb-6">
              <li>✓ 无限生成次数</li>
              <li>✓ 优先处理队列</li>
              <li>✓ 所有功能解锁</li>
            </ul>
            <button className="btn-primary w-full">选择</button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-gray-200">
        <div className="text-center text-gray-500">
          <p>© 2024 AI Avatar Generator. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
