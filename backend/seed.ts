import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clean existing data
  await prisma.style.deleteMany({});
  await prisma.template.deleteMany({});

  console.log('📝 Seeding styles...');

  // Seed styles
  const styles = await prisma.style.createMany({
    data: [
      {
        name: 'cartoon',
        displayName: '卡通',
        description: '可爱的卡通风格，适合社交媒体头像',
        promptPrefix: 'cartoon style, cute, vibrant colors, simple shapes, clean lines, expressive',
        negativePrompt: 'realistic, photorealistic, detailed, photograph',
        sortOrder: 1,
      },
      {
        name: 'realistic',
        displayName: '写实',
        description: '逼真的写实风格，专业摄影效果',
        promptPrefix: 'realistic, photorealistic, detailed, professional photography, studio lighting, 8k resolution',
        negativePrompt: 'cartoon, anime, drawing, sketch, painting, illustration',
        sortOrder: 2,
      },
      {
        name: 'anime',
        displayName: '动漫',
        description: '日系动漫风格，二次元效果',
        promptPrefix: 'anime style, manga, cel shaded, vibrant colors, Japanese animation, detailed eyes',
        negativePrompt: 'realistic, photorealistic, western cartoon, 3d render',
        sortOrder: 3,
      },
      {
        name: 'pixel',
        displayName: '像素',
        description: '复古像素风格，游戏感十足',
        promptPrefix: 'pixel art, 8-bit, retro game style, limited palette, nostaglic, game sprite',
        negativePrompt: 'realistic, smooth, high resolution, anti-aliased',
        sortOrder: 4,
      },
      {
        name: 'oil-painting',
        displayName: '油画',
        description: '艺术油画风格，经典画作效果',
        promptPrefix: 'oil painting, artistic, brush strokes, classical art style, masterpiece, museum quality',
        negativePrompt: 'digital, cartoon, anime, photograph, screenshot',
        sortOrder: 5,
      },
      {
        name: 'watercolor',
        displayName: '水彩',
        description: '柔和的水彩画风格',
        promptPrefix: 'watercolor painting, soft colors, artistic, dreamy, flowing, paper texture',
        negativePrompt: 'digital, sharp, photorealistic',
        sortOrder: 6,
      },
      {
        name: 'cyberpunk',
        displayName: '赛博朋克',
        description: '未来科技感，霓虹灯效果',
        promptPrefix: 'cyberpunk style, neon lights, futuristic, sci-fi, high tech, dark atmosphere',
        negativePrompt: 'natural, rustic, vintage, fantasy',
        sortOrder: 7,
      },
      {
        name: 'fantasy',
        displayName: '奇幻',
        description: '奇幻魔法风格，梦幻效果',
        promptPrefix: 'fantasy art, magical, ethereal, mystical, glowing, enchanted, detailed background',
        negativePrompt: 'modern, urban, realistic, technology',
        sortOrder: 8,
      },
      {
        name: 'minimalist',
        displayName: '极简',
        description: '简约线条风格，现代设计感',
        promptPrefix: 'minimalist, simple lines, clean design, vector art, flat design, modern',
        negativePrompt: 'complex, detailed, realistic, textured',
        sortOrder: 9,
      },
      {
        name: 'ghibli',
        displayName: '吉卜力',
        description: '宫崎骏风格，温馨治愈',
        promptPrefix: 'studio ghibli style, miyazaki, whimsical, hand drawn, pastoral, soft colors',
        negativePrompt: 'realistic, 3d, digital, dark, gritty',
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  console.log('📦 Seeding templates...');

  // Seed meme templates
  const templates = await prisma.template.createMany({
    data: [
      // Surprise expressions
      {
        name: '惊讶脸',
        category: 'meme',
        description: '经典的惊讶表情模板，适合表达意外',
        previewUrl: '/templates/surprise.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 1,
      },
      {
        name: '震惊',
        category: 'meme',
        description: '极度震惊的表情',
        previewUrl: '/templates/shocked.png',
        config: { textPosition: 'top', fontSize: 28, textColor: 'white' },
        sortOrder: 2,
      },
      // Happy expressions
      {
        name: '开心脸',
        category: 'meme',
        description: '开心的表情模板',
        previewUrl: '/templates/happy.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 3,
      },
      {
        name: '大笑',
        category: 'meme',
        description: '捧腹大笑的表情',
        previewUrl: '/templates/laughing.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 4,
      },
      // Negative expressions
      {
        name: '无语脸',
        category: 'meme',
        description: '无语的表情模板',
        previewUrl: '/templates/speechless.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 5,
      },
      {
        name: '思考',
        category: 'meme',
        description: '深沉思考的表情',
        previewUrl: '/templates/thinking.png',
        config: { textPosition: 'top', fontSize: 24, textColor: 'white' },
        sortOrder: 6,
      },
      {
        name: '疑惑',
        category: 'meme',
        description: '困惑不解的表情',
        previewUrl: '/templates/confused.png',
        config: { textPosition: 'top', fontSize: 24, textColor: 'white' },
        sortOrder: 7,
      },
      {
        name: '生气',
        category: 'meme',
        description: '愤怒生气的表情',
        previewUrl: '/templates/angry.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 8,
      },
      {
        name: '哭泣',
        category: 'meme',
        description: '伤心哭泣的表情',
        previewUrl: '/templates/crying.png',
        config: { textPosition: 'top', fontSize: 24, textColor: 'white' },
        sortOrder: 9,
      },
      // Special templates
      {
        name: '打工人',
        category: 'meme',
        description: '打工人专属表情',
        previewUrl: '/templates/worker.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 10,
      },
      {
        name: '摸鱼',
        category: 'meme',
        description: '摸鱼划水表情',
        previewUrl: '/templates/slacking.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 11,
      },
      {
        name: '吃瓜',
        category: 'meme',
        description: '吃瓜群众表情',
        previewUrl: '/templates/gossip.png',
        config: { textPosition: 'bottom', fontSize: 24, textColor: 'white' },
        sortOrder: 12,
      },
      // Avatar templates
      {
        name: '职业头像',
        category: 'avatar',
        description: '专业职业头像模板',
        previewUrl: '/templates/professional.png',
        config: { style: 'realistic', background: 'solid' },
        sortOrder: 1,
      },
      {
        name: '社交头像',
        category: 'avatar',
        description: '社交媒体头像模板',
        previewUrl: '/templates/social.png',
        config: { style: 'cartoon', background: 'gradient' },
        sortOrder: 2,
      },
      {
        name: '游戏头像',
        category: 'avatar',
        description: '游戏风格头像模板',
        previewUrl: '/templates/gaming.png',
        config: { style: 'cyberpunk', background: 'dark' },
        sortOrder: 3,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Seed completed!');
  console.log(`   - ${styles.count} styles created`);
  console.log(`   - ${templates.count} templates created`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
