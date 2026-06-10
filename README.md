# OneShare

一键分享 Chrome 插件：生成链接推荐语、分享二维码、AI 总结网页核心内容、快速提取图片并批量下载。

## 功能

### 推荐语（Tab 1）

- **5 种推荐风格**：朋友闲聊、工作专业、极简一句、安利种草、讨论开场
- **离线可用**：未配置 API Key 时，使用本地模板生成，无需网络
- **AI 增强（可选）**：配置 OpenAI 兼容 API 后，生成更自然的推荐语
- **一键复制**：每条推荐语已包含链接，复制即用
- **链接精简**：自动移除 `utm_*`、`fbclid`、`gclid`、`spm` 等追踪参数，只保留干净 URL

### 分享二维码（全局入口）

- **一键生成**：点击右上角二维码图标，自动为当前页生成分享码
- **手机扫码打开**：扫码即可在手机上打开同一页面
- **干净链接**：二维码内容为已去除追踪参数的 URL
- **复制 / 保存**：支持复制链接、保存二维码 PNG 图片

### 内容总结（Tab 2）

- **全文识别**：自动提取正文、小标题、图片描述（alt）等
- **AI 智能分析**：配置 API 后总结概述、核心知识点、核心价值
- **图片结合分析**：将配图 alt 与正文一并纳入总结
- **本地摘要兜底**：未配置 API 时基于标题/摘要/正文生成基础总结
- **一键复制**：复制结构化总结（含链接）

### 图片提取（Tab 3）

- **快速扫描**：提取 `<img>`、懒加载图、`srcset`、`og:image`、背景图等
- **像素筛选**：按最小/最大宽高、格式、面积排序；预设「大图 / 中图 / 小图标」
- **默认隐藏小图标**：过滤 &lt;80px 的 tracker / favicon
- **点选下载**：点击图片选中，支持全选、批量下载、复制链接
- **宽高比筛选**：横图 / 竖图 / 方形，适合封面、壁纸、头像场景
- **灯箱预览**：悬停 0.5s 后浮层自动吸附在鼠标旁（上下左右自适应），避让光标与缩略图
- **自动去重**：相同 URL 只保留最大尺寸版本

## 安装（开发者模式）

1. 打开 Chrome，访问 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本仓库根目录

## 使用

### 生成推荐语

1. 打开任意网页（文章、博客、GitHub 等）
2. 点击 **OneShare** 图标 → **推荐语** Tab
3. 选择风格 → **复制** → 粘贴到微信 / 飞书 / Slack

### 分享二维码

1. 打开任意网页
2. 点击 **OneShare** 图标 → 右上角 **二维码** 按钮
3. 用手机扫码即可在手机上打开当前页
4. 可 **复制链接** 或 **保存图片** 分享给他人

### 总结网页

1. 打开文章 / 博客 / 文档页 → **OneShare** → **总结** Tab
2. 等待分析完成，查看概述、核心知识点、核心价值
3. 点击 **复制总结** 粘贴到笔记或聊天工具
4. 推荐在设置中配置 AI API，获得更精准的知识提炼

### 提取图片

1. 打开目标网页 → **OneShare** → **图片** Tab
2. 用预设或自定义像素区间筛选
3. 用宽高比筛选横图 / 竖图 / 方形
4. 点击缩略图选中 → **下载已选** 或 **复制链接**
5. 悬停缩略图 0.5s，预览浮层自动出现在鼠标旁；移入预览框可操作，移开关闭

## 可扩展特性（路线图）

| 特性 | 说明 |
|------|------|
| 打包 ZIP 下载 | 将已选图片打包为一个压缩包，减少多次下载提示 |
| 最大图一键下载 | 自动选中当前页面积最大的一张 |
| 来源标注筛选 | 按 `img` / `background` / `og:image` 来源过滤 |
| 文件名自定义 | 支持 `{title}-{index}-{width}x{height}` 模板 |
| Side Panel 宽屏模式 | 更大预览区，适合图片密集型页面 |
| 滚动懒加载补扫 | 自动滚动页面触发懒加载后再扫描 |

### 不支持的页面

以下页面无法提取内容，插件会提示错误：

- `chrome://` 等浏览器内置页
- 空白页（`chrome://newtab`）
- 部分 PDF 预览页

## AI 配置（可选）

1. 点击插件弹窗底部的「设置」，或右键扩展图标 → 选项
2. 填写 API Key、Base URL、模型名称
3. 保存后，首次使用 AI 生成时会请求访问 API 域名的权限

### 常用配置

| 服务商 | API Base URL | 模型示例 |
|--------|--------------|----------|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |

## 隐私

- **本地模板模式**：零网络请求，页面内容不离开浏览器
- **AI 模式**：仅将标题、摘要发送至你自配的 API
- API Key 存储在 `chrome.storage.local`，不上传至第三方
- 不记录浏览历史

## 项目结构

```
OneShare/
├── manifest.json          # 扩展配置
├── popup/                 # 弹窗 UI
├── content/
│   ├── extract.js           # 页面元数据提取
│   ├── extract-summary.js   # 正文 + 图片信息提取
│   └── extract-images.js    # 页面图片扫描
├── background/              # Service Worker（AI / 下载）
├── lib/                     # 模板引擎、总结引擎、AI 客户端、二维码生成
├── options/               # 设置页
├── icons/                 # 扩展图标
├── store/                 # 商店截图与 128 图标
└── docs/                  # 隐私政策等上架文档
```

## 发布到 Chrome 商店

上架素材已就绪，可直接使用：

### 图标（128×128）

- 商店展示：[`store/icon-128.png`](store/icon-128.png)
- 扩展内引用：[`icons/icon128.png`](icons/icon128.png)（16 / 48 / 128 已由脚本统一生成）

设计：蓝色圆角底 + 链接分享图形 + 「1」角标，呼应 OneShare 一键分享。

重新生成：

```bash
python3 store/generate-assets.py
```

### 宣传截图（1280×800）

| 文件 | 内容 |
|------|------|
| [`store/screenshot-01-hero.png`](store/screenshot-01-hero.png) | 主图：一键分享核心流程 + 弹窗预览 |
| [`store/screenshot-02-styles.png`](store/screenshot-02-styles.png) | 五种推荐风格说明 |
| [`store/screenshot-03-privacy.png`](store/screenshot-03-privacy.png) | 隐私优先、离线可用、可选 AI |

更多说明见 [`store/README.md`](store/README.md)。

### 隐私政策页面

- 页面文件：[`docs/privacy-policy.html`](docs/privacy-policy.html)
- 涵盖：本地模式零上传、AI 模式数据仅发往用户自配 API、权限说明、第三方服务商

**上架时需填写可公开访问的 URL**，推荐通过 GitHub Pages 托管：

1. 仓库 Settings → Pages → Source 选 `main` 分支 `/docs` 或 `docs/` 文件夹
2. 隐私政策 URL 示例：`https://<username>.github.io/OneShare/docs/privacy-policy.html`

### 提交审核

在 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) 上传 `oneshare.zip`，填写名称 **OneShare**、截图、隐私政策 URL 后提交。

## 本地打包

```bash
zip -r oneshare.zip . -x "*.zip" -x ".DS_Store" -x ".git/*"
```
