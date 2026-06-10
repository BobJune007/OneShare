# OneShare

一键分享 Chrome 插件：根据当前网页内容，生成多种风格的链接推荐语，复制后可直接粘贴到微信、飞书、Slack 等聊天工具。

## 功能

- **5 种推荐风格**：朋友闲聊、工作专业、极简一句、安利种草、讨论开场
- **离线可用**：未配置 API Key 时，使用本地模板生成，无需网络
- **AI 增强（可选）**：配置 OpenAI 兼容 API 后，生成更自然的推荐语
- **一键复制**：每条推荐语已包含链接，复制即用
- **链接精简**：自动移除 `utm_*`、`fbclid`、`gclid`、`spm` 等追踪参数，只保留干净 URL

## 安装（开发者模式）

1. 打开 Chrome，访问 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本仓库根目录

## 使用

1. 打开任意网页（文章、博客、GitHub 等）
2. 点击浏览器工具栏中的 **OneShare** 图标
3. 等待生成完成，选择合适风格的推荐语
4. 点击「复制」，粘贴到微信 / 飞书 / Slack 发送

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
├── content/extract.js     # 页面元数据提取
├── background/            # Service Worker（AI 请求代理）
├── lib/                   # 模板引擎、AI 客户端
├── options/               # 设置页
└── icons/                 # 扩展图标
```

## 发布到 Chrome 商店（预留）

上架前需准备：

- 128×128 图标与宣传截图
- 隐私政策页面（说明 AI 模式下数据发送至用户自配 API）
- 在 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) 提交审核

## 本地打包

```bash
zip -r oneshare.zip . -x "*.zip" -x ".DS_Store" -x ".git/*"
```
