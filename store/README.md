# OneShare 商店上架素材

本目录包含 Chrome Web Store 提交所需的图标与宣传截图。

## 素材清单

| 文件 | 尺寸 | 用途 |
|------|------|------|
| `icon-128.png` | 128×128 | 商店详情页展示图标（与 `icons/icon128.png` 同步） |
| `screenshot-01-hero.png` | 1280×800 | 主宣传图：一键分享核心体验 |
| `screenshot-02-styles.png` | 1280×800 | 功能图：五种推荐风格 |
| `screenshot-03-privacy.png` | 1280×800 | 信任图：隐私优先、离线可用 |

## 图标设计说明

- **图形**：双环链接 + 分享箭头，表达「分享链接」
- **角标「1」**：呼应 OneShare「一键分享」
- **主色**：`#1A73E8`，与插件弹窗 UI 一致
- **输出**：脚本同时更新 `icons/icon16.png`、`icon48.png`、`icon128.png`

## 重新生成素材

```bash
python3 store/generate-assets.py
```

依赖：Python 3 + Pillow（`pip install pillow`）

## Chrome 商店填写建议

**扩展名称**：OneShare

**简短说明**（132 字以内）：
> 一键生成链接分享推荐语，支持微信、飞书、Slack。五种风格任选，自动精简追踪参数，可选 AI 增强。

**详细说明**可引用 README 中的功能列表。

**隐私政策 URL**：
- GitHub Pages：`https://<username>.github.io/OneShare/docs/privacy-policy.html`
- 或仓库直链：`https://raw.githubusercontent.com/<username>/OneShare/main/docs/privacy-policy.html`（若使用 GitHub Pages 更推荐前者）

**分类**：生产力工具 / Productivity

**截图上传顺序**：
1. `screenshot-01-hero.png`
2. `screenshot-02-styles.png`
3. `screenshot-03-privacy.png`
