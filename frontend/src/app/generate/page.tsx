'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { generationApi, styleApi } from '@/services/api';
import { useUserStore } from '@/store/userStore';
import { Loader2, Sparkles, Download, Share2, ArrowLeft } from 'lucide-react';

interface Style {
  id: string;
  name: string;
  displayName: string;
  previewUrl?: string;
}

function GeneratePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, quota } = useUserStore();

  const [type, setType] = useState<'avatar' | 'meme'>(searchParams.get('type') as 'avatar' | 'meme' || 'avatar');
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [styles, setStyles] = useState<Style[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pollingId, setPollingId] = useState<string | null>(null);

  useEffect(() => {
    loadStyles();
  }, []);

  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (typeParam === 'avatar' || typeParam === 'meme') {
      setType(typeParam);
    }
  }, [searchParams]);

  const loadStyles = async () => {
    try {
      setLoading(true);
      const response = await styleApi.getAll() as any;
      setStyles(response.data || []);
    } catch (err) {
      console.error('Failed to load styles:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('请输入描述');
      return;
    }

    if (!user) {
      router.push('/login');
      return;
    }

    if (quota && quota.remaining !== -1 && quota.remaining <= 0) {
      router.push('/pricing');
      return;
    }

    try {
      setGenerating(true);
      setError(null);
      setResult(null);

      const apiCall = type === 'avatar'
        ? generationApi.generateAvatar({ prompt, style: selectedStyle })
        : generationApi.generateMeme({ prompt, style: selectedStyle });

      const response = await apiCall as any;
      const generationId = response.data.generationId;

      // Start polling for result
      setPollingId(generationId);
      pollForResult(generationId);
    } catch (err: any) {
      setError(err.error?.message || '生成失败，请重试');
      setGenerating(false);
    }
  };

  const pollForResult = async (id: string) => {
    const maxAttempts = 60; // 60 * 2 = 120 seconds max
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await generationApi.getById(id) as any;
        const generation = response.data;

        if (generation.status === 'completed') {
          setResult(generation.resultUrl);
          setGenerating(false);
          setPollingId(null);
          // Refresh quota
          return;
        }

        if (generation.status === 'failed') {
          setError(generation.errorMessage || '生成失败');
          setGenerating(false);
          setPollingId(null);
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          setError('生成超时，请重试');
          setGenerating(false);
          setPollingId(null);
        }
      } catch (err) {
        setError('获取结果失败');
        setGenerating(false);
        setPollingId(null);
      }
    };

    poll();
  };

  const handleDownload = async () => {
    if (!result) return;

    try {
      const response = await fetch(result);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-${type}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-gray-600 hover:text-gray-800">
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </Link>
        {user && quota && (
          <div className="text-gray-600">
            剩余次数: <span className="font-semibold">{quota.remaining === -1 ? '∞' : quota.remaining}</span>
          </div>
        )}
      </header>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Type Tabs */}
        <div className="flex gap-4 mb-8 justify-center">
          <button
            onClick={() => setType('avatar')}
            className={`px-6 py-3 rounded-xl font-medium transition ${
              type === 'avatar'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            🖼️ 生成头像
          </button>
          <button
            onClick={() => setType('meme')}
            className={`px-6 py-3 rounded-xl font-medium transition ${
              type === 'meme'
                ? 'bg-purple-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            😄 生成表情包
          </button>
        </div>

        {/* Style Selection */}
        <div className="card p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">选择风格</h3>
          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setSelectedStyle('')}
                className={`px-4 py-2 rounded-lg border-2 transition ${
                  selectedStyle === ''
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                默认
              </button>
              {styles.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.name)}
                  className={`px-4 py-2 rounded-lg border-2 transition ${
                    selectedStyle === style.name
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {style.displayName}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Input */}
        <div className="card p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">
            {type === 'avatar' ? '描述你想要的头像' : '描述你想要的表情包'}
          </h3>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={type === 'avatar'
              ? '例如：一个戴眼镜的程序员，蓝色背景，卡通风格...'
              : '例如：一个惊讶的表情，张嘴，瞪大眼睛...'
            }
            className="input-field min-h-[120px] resize-none"
          />
          <p className="text-sm text-gray-500 mt-2">
            提示：描述越详细，生成效果越好
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={generating || !prompt.trim()}
          className={`w-full py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 transition ${
            generating || !prompt.trim()
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-primary-600 hover:bg-primary-700 text-white'
          }`}
        >
          {generating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              生成中... (预计10-15秒)
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              开始生成
            </>
          )}
        </button>

        {/* Result Preview */}
        {result && (
          <div className="card p-6 mt-8">
            <h3 className="text-lg font-semibold mb-4">生成结果</h3>
            <div className="flex flex-col items-center">
              <img
                src={result}
                alt="Generated result"
                className="max-w-full rounded-lg shadow-md mb-6"
              />
              <div className="flex gap-4">
                <button
                  onClick={handleDownload}
                  className="btn-primary flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  下载图片
                </button>
                <button className="btn-secondary flex items-center gap-2">
                  <Share2 className="w-4 h-4" />
                  分享
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>}>
      <GeneratePageContent />
    </Suspense>
  );
}
