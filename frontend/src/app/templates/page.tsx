'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { templateApi } from '@/services/api';
import { ArrowLeft } from 'lucide-react';

interface Template {
  id: string;
  name: string;
  category: string;
  description?: string;
  previewUrl: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  useEffect(() => {
    loadTemplates();
  }, [activeCategory]);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const params = activeCategory !== 'all' ? { category: activeCategory } : {};
      const response = await templateApi.getAll(params) as any;
      setTemplates(response.data || []);
    } catch (err) {
      console.error('Failed to load templates:', err);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: 'all', name: '全部' },
    { id: 'avatar', name: '头像' },
    { id: 'meme', name: '表情包' },
  ];

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <Link href="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </Link>
      </header>

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-center mb-8">模板库</h1>

        {/* Category Tabs */}
        <div className="flex justify-center gap-4 mb-8">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-6 py-2 rounded-lg font-medium transition ${
                activeCategory === cat.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : templates.length === 0 ? (
          <div className="text-center py-12 text-gray-500">暂无模板</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {templates.map((template) => (
              <Link
                key={template.id}
                href={`/generate?type=${template.category}&template=${template.id}`}
                className="card overflow-hidden hover:scale-105 transition-transform"
              >
                <div className="aspect-square bg-gray-100">
                  <img
                    src={template.previewUrl}
                    alt={template.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-medium text-gray-900">{template.name}</h3>
                  {template.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {template.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
