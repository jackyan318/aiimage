# AI头像/表情包生成器 - 产品需求文档 (PRD)

> 文档版本：v1.0
> 创建日期：2026-02-14
> 状态：待确认

---

## 一、产品概述

### 1.1 产品定位
AI驱动的头像与表情包生成器，面向社交媒体用户（Z世代/X用户），支持个性化头像生成和中文Meme模板创作。

### 1.2 核心价值
- **快速生成**：基于Stable Diffusion的高质量图像生成
- **本土化**：支持中文Meme模板，贴合国内用户需求
- **低门槛**：简单易用的Web界面，无需技术背景

### 1.3 目标用户
| 用户群体 | 特征 | 使用场景 |
|---------|------|---------|
| Z世代 (18-25岁) | 社交媒体重度用户 | 个性化社交头像、朋友圈表情包 |
| X用户 (25-35岁) | 追求独特表达 | 工作群表情、个性化品牌形象 |

---

## 二、产品路线图

### Phase 1: MVP (Week 1-2)
- [ ] 基础头像生成功能
- [ ] 5-10个预设风格模板
- [ ] 简单的文字叠加功能
- [ ] 单次付费流程

### Phase 2: 增强版 (Week 3-4)
- [ ] 中文Meme模板库 (20+)
- [ ] 风格迁移功能
- [ ] 订阅制付费
- [ ] 生成历史记录

### Phase 3: 完整版 (Month 2+)
- [ ] 用户社区/作品分享
- [ ] 自定义模板上传
- [ ] API开放

---

## 三、商业模式

| 付费模式 | 价格 | 适用场景 |
|---------|------|---------|
| 按次付费 | $0.99/次 | 偶尔使用的用户 |
| 无限订阅 | $9.99/月 | 高频创作者 |

**预期收益**：日付费用户数百人

---

## 四、架构设计蓝图

### 4.1 系统架构图

```mermaid
flowchart TB
    subgraph Client["客户端层"]
        WebApp["Web应用 (React/Vue)"]
        MobileWeb["移动端H5"]
    end

    subgraph Gateway["网关层"]
        APIGateway["API Gateway"]
        Auth["认证服务"]
        RateLimit["限流器"]
    end

    subgraph Services["业务服务层"]
        UserService["用户服务"]
        GenerationService["生成服务"]
        TemplateService["模板服务"]
        PaymentService["支付服务"]
    end

    subgraph AI["AI引擎层"]
        SDWrapper["Stable Diffusion Wrapper"]
        GrokAPI["Grok API"]
        PromptEngine["提示词引擎"]
    end

    subgraph Storage["存储层"]
        DB[(PostgreSQL)]
        Cache[(Redis)]
        S3[(对象存储)]
    end

    WebApp --> APIGateway
    MobileWeb --> APIGateway
    APIGateway --> Auth
    APIGateway --> RateLimit
    Auth --> UserService
    RateLimit --> GenerationService
    RateLimit --> TemplateService
    RateLimit --> PaymentService
    GenerationService --> SDWrapper
    GenerationService --> GrokAPI
    GenerationService --> PromptEngine
    UserService --> DB
    GenerationService --> S3
    TemplateService --> DB
    PaymentService --> DB
    GenerationService --> Cache
```

### 4.2 核心业务流程 - 图像生成序列图

```mermaid
sequenceDiagram
    participant U as 用户
    participant FE as 前端
    participant GW as API网关
    participant GS as 生成服务
    participant PE as 提示词引擎
    participant SD as Stable Diffusion
    participant S3 as 对象存储
    participant DB as 数据库

    U->>FE: 选择风格/上传参考图
    FE->>GW: POST /api/generate
    GW->>GW: 验证Token/检查配额
    GW->>GS: 请求生成

    GS->>PE: 构建优化提示词
    PE-->>GS: 返回增强Prompt

    GS->>SD: 发送生成请求
    SD-->>GS: 返回生成图像(Base64)

    GS->>S3: 上传图像
    S3-->>GS: 返回图像URL

    GS->>DB: 保存生成记录
    GS-->>GW: 返回结果
    GW-->>FE: 返回图像URL
    FE-->>U: 展示生成结果
```

### 4.3 支付流程序列图

```mermaid
sequenceDiagram
    participant U as 用户
    participant FE as 前端
    participant PS as 支付服务
    participant PP as 支付平台
    participant DB as 数据库

    U->>FE: 选择付费方案
    FE->>PS: POST /api/payment/create
    PS->>DB: 创建订单(待支付)
    PS->>PP: 调用支付接口
    PP-->>PS: 返回支付链接

    PS-->>FE: 返回支付信息
    FE-->>U: 跳转支付页面

    U->>PP: 完成支付
    PP->>PS: Webhook回调
    PS->>DB: 更新订单状态
    PS->>DB: 更新用户配额

    PS-->>FE: 支付成功通知
    FE-->>U: 显示成功+可用次数
```

### 4.4 Meme模板生成流程

```mermaid
flowchart LR
    A[用户选择Meme模板] --> B[输入自定义文字]
    B --> C{选择生成模式}
    C -->|AI头像+模板| D[生成AI头像]
    C -->|上传照片+模板| E[处理用户照片]
    D --> F[合成Meme]
    E --> F
    F --> G[添加中文文字]
    G --> H[输出最终图像]
```

---

## 五、组件交互说明

### 5.1 项目文件结构

```
AIimage/
├── frontend/                 # 前端应用
│   ├── src/
│   │   ├── components/       # UI组件
│   │   │   ├── StyleSelector.tsx    # 风格选择器
│   │   │   ├── MemeEditor.tsx       # Meme编辑器
│   │   │   ├── ImagePreview.tsx     # 图像预览
│   │   │   └── PaymentModal.tsx     # 支付弹窗
│   │   ├── pages/           # 页面
│   │   │   ├── Home.tsx            # 首页
│   │   │   ├── Generator.tsx       # 生成页
│   │   │   ├── Templates.tsx       # 模板库
│   │   │   └── Profile.tsx         # 用户中心
│   │   ├── services/        # API服务
│   │   │   ├── api.ts              # API封装
│   │   │   └── auth.ts             # 认证服务
│   │   └── store/           # 状态管理
│   │       └── userStore.ts        # 用户状态
│   └── package.json
│
├── backend/                  # 后端服务
│   ├── src/
│   │   ├── controllers/     # 控制器
│   │   │   ├── generation.controller.ts
│   │   │   ├── template.controller.ts
│   │   │   ├── payment.controller.ts
│   │   │   └── user.controller.ts
│   │   ├── services/        # 业务逻辑
│   │   │   ├── sd-wrapper.service.ts   # SD封装
│   │   │   ├── grok.service.ts         # Grok集成
│   │   │   ├── prompt.service.ts       # 提示词优化
│   │   │   └── image.service.ts        # 图像处理
│   │   ├── middleware/      # 中间件
│   │   │   ├── auth.middleware.ts
│   │   │   └── rate-limit.middleware.ts
│   │   ├── models/          # 数据模型
│   │   │   ├── user.model.ts
│   │   │   ├── generation.model.ts
│   │   │   └── payment.model.ts
│   │   └── utils/           # 工具函数
│   │       └── image-utils.ts
│   └── package.json
│
├── sd-engine/               # Stable Diffusion引擎
│   ├── webui/              # SD WebUI
│   ├── models/             # 模型文件
│   └── extensions/         # API扩展
│
├── docs/                    # 文档
│   └── api-spec.yaml       # API规范
│
└── docker-compose.yml      # 容器编排
```

### 5.2 模块依赖关系

```mermaid
flowchart TD
    subgraph Frontend["前端模块"]
        Home[首页] --> Generator[生成器]
        Home --> Templates[模板库]
        Generator --> StyleSelector[风格选择]
        Generator --> MemeEditor[Meme编辑]
        Generator --> ImagePreview[图像预览]
        Profile[用户中心] --> PaymentModal[支付]
    end

    subgraph Backend["后端模块"]
        API[API路由] --> AuthMW[认证中间件]
        API --> RateLimitMW[限流中间件]
        AuthMW --> Controllers[控制器层]
        RateLimitMW --> Controllers
        Controllers --> Services[服务层]
        Services --> Models[数据模型]
        Services --> SDWrapper[SD封装]
        Services --> GrokService[Grok服务]
    end

    Frontend -->|HTTP/WebSocket| Backend
    SDWrapper -->|API调用| SDEngine[SD引擎]
```

### 5.3 新增模块与现有模块调用关系

| 新增模块 | 依赖的现有模块 | 调用方式 |
|---------|--------------|---------|
| StyleSelector | api.ts, userStore | 状态订阅 + API调用 |
| MemeEditor | api.ts, Canvas API | 直接调用 |
| generation.controller | auth.middleware, sd-wrapper.service | 依赖注入 |
| sd-wrapper.service | 外部SD WebUI API | HTTP POST |
| prompt.service | grok.service | 异步调用 |
| payment.controller | user.service, 外部支付SDK | 事件驱动 |

---

## 六、技术选型与风险

### 6.1 技术栈选型

| 层级 | 技术选型 | 选型理由 |
|-----|---------|---------|
| **前端框架** | Next.js 14 + TypeScript | SSR支持、SEO友好、类型安全 |
| **UI组件** | Tailwind CSS + shadcn/ui | 快速开发、高度可定制 |
| **状态管理** | Zustand | 轻量、简洁、TypeScript友好 |
| **后端框架** | Node.js + Express/Fastify | 生态丰富、易于集成SD API |
| **数据库** | PostgreSQL + Prisma | 关系型数据、ORM支持 |
| **缓存** | Redis | 会话管理、限流计数 |
| **对象存储** | AWS S3 / 阿里云OSS | 图像存储、CDN分发 |
| **AI引擎** | Stable Diffusion WebUI | 成熟稳定、API完善 |
| **AI辅助** | Grok API | 提示词优化、内容审核 |
| **支付** | Stripe / 微信支付 | 国际化 + 本土化 |

### 6.2 关键技术风险

| 风险项 | 风险等级 | 描述 | 缓解措施 |
|-------|---------|------|---------|
| **SD生成延迟** | 🟡 中 | 单次生成需5-15秒 | 异步队列 + WebSocket推送 + 生成进度提示 |
| **GPU资源成本** | 🟠 高 | SD需要GPU服务器 | 使用云GPU按需付费 / 自建GPU集群负载均衡 |
| **并发限制** | 🟡 中 | 单GPU并发有限 | 请求队列 + 优先级调度 + 弹性扩容 |
| **内容安全** | 🔴 高 | AI可能生成不当内容 | Grok内容审核 + 敏感词过滤 + 人工抽查 |
| **支付合规** | 🟡 中 | 跨境支付监管 | 接入合规支付渠道 + 实名认证 |
| **版权风险** | 🟠 高 | 生成图像版权归属 | 用户协议明确 + 原创性声明 |
| **Grok API依赖** | 🟡 中 | 外部服务稳定性 | 降级方案(本地规则) + 熔断机制 |

### 6.3 性能指标要求

| 指标 | 目标值 |
|-----|-------|
| 图像生成响应时间 | < 15秒 (P95) |
| API响应时间 | < 200ms |
| 并发用户支持 | 100+ |
| 系统可用性 | 99.5% |
| 图像存储成本 | <$0.01/张 |

---

## 七、API设计摘要

### 7.1 核心API端点

```
POST   /api/auth/login           # 用户登录
POST   /api/auth/register        # 用户注册

POST   /api/generate/avatar      # 生成头像
POST   /api/generate/meme        # 生成Meme
GET    /api/generate/history     # 生成历史
GET    /api/generate/:id         # 获取生成结果

GET    /api/templates            # 模板列表
GET    /api/templates/:id        # 模板详情

POST   /api/payment/create       # 创建支付
POST   /api/payment/webhook      # 支付回调
GET    /api/payment/orders       # 订单列表

GET    /api/user/profile         # 用户信息
GET    /api/user/quota           # 剩余配额
```

### 7.2 WebSocket事件

```
connect              # 连接建立
generate:progress    # 生成进度更新
generate:complete    # 生成完成
generate:error       # 生成失败
```

---

## 八、数据库模型

```mermaid
erDiagram
    USERS ||--o{ GENERATIONS : creates
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ QUOTA : has

    USERS {
        uuid id PK
        string email
        string password_hash
        string nickname
        string avatar_url
        timestamp created_at
        timestamp updated_at
    }

    GENERATIONS {
        uuid id PK
        uuid user_id FK
        string type
        json params
        string prompt
        string result_url
        string status
        timestamp created_at
    }

    PAYMENTS {
        uuid id PK
        uuid user_id FK
        string order_no
        decimal amount
        string currency
        string status
        string payment_method
        timestamp paid_at
        timestamp created_at
    }

    QUOTA {
        uuid id PK
        uuid user_id FK
        integer remaining
        string plan_type
        timestamp expires_at
    }

    TEMPLATES {
        uuid id PK
        string name
        string category
        string preview_url
        json config
        boolean is_active
    }
```

---

## 九、部署架构

```mermaid
flowchart TB
    subgraph Cloud["云服务"]
        CDN[CDN分发]
        LB[负载均衡]
    end

    subgraph K8s["Kubernetes集群"]
        FE1[前端Pod 1]
        FE2[前端Pod 2]
        BE1[后端Pod 1]
        BE2[后端Pod 2]
    end

    subgraph GPU["GPU节点"]
        SD1[SD实例 1]
        SD2[SD实例 2]
    end

    subgraph Data["数据层"]
        PG[(PostgreSQL主从)]
        Redis[(Redis集群)]
        OSS[(对象存储)]
    end

    CDN --> LB
    LB --> FE1
    LB --> FE2
    FE1 --> BE1
    FE2 --> BE2
    BE1 --> SD1
    BE1 --> SD2
    BE2 --> SD1
    BE2 --> SD2
    BE1 --> PG
    BE2 --> PG
    BE1 --> Redis
    BE2 --> Redis
    SD1 --> OSS
    SD2 --> OSS
```

---

## 十、下一步行动

1. [ ] **确认PRD内容** - 用户审核并确认需求
2. [ ] **环境搭建** - 配置开发环境、SD WebUI
3. [ ] **数据库设计** - 创建Prisma Schema
4. [ ] **API开发** - 实现核心接口
5. [ ] **前端开发** - 实现MVP界面
6. [ ] **集成测试** - 端到端测试
7. [ ] **部署上线** - 生产环境部署

---

## 附录：MVP原型图说明

### A.1 首页布局
```
┌─────────────────────────────────────┐
│  Logo    [生成] [模板] [登录/用户]   │
├─────────────────────────────────────┤
│                                     │
│     🎨 AI头像 & 表情包生成器        │
│                                     │
│  ┌─────────┐  ┌─────────┐          │
│  │ 生成头像 │  │ 生成Meme │          │
│  └─────────┘  └─────────┘          │
│                                     │
│  [输入描述或选择风格...]             │
│                                     │
│  热门风格: 🎭 卡通 | 📷 写实 | 🎨 动漫 │
│                                     │
└─────────────────────────────────────┘
```

### A.2 生成页面
```
┌─────────────────────────────────────┐
│  ← 返回    AI头像生成               │
├─────────────────────────────────────┤
│  风格选择:                          │
│  [卡通] [写实] [动漫] [像素] [油画]  │
│                                     │
│  描述你的头像:                       │
│  ┌─────────────────────────────┐   │
│  │ 戴眼镜的程序员，蓝色背景...  │   │
│  └─────────────────────────────┘   │
│                                     │
│  参考图(可选): [上传图片]            │
│                                     │
│  ┌─────────────────────────────┐   │
│  │                             │   │
│  │     [预览区域]              │   │
│  │                             │   │
│  └─────────────────────────────┘   │
│                                     │
│  [🔄 生成] [💾 下载] [📤 分享]      │
│                                     │
│  剩余次数: 3次 | [购买更多]          │
└─────────────────────────────────────┘
```

---

**文档结束**

*此PRD将作为项目开发的基准文档，后续变更需版本记录。*
