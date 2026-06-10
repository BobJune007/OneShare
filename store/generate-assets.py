#!/usr/bin/env python3
"""Generate OneShare store icons and promotional screenshots."""

from __future__ import annotations

import math
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "icons"
STORE_DIR = Path(__file__).resolve().parent

BLUE = "#1A73E8"
BLUE_DARK = "#1557B0"
WHITE = "#FFFFFF"
BG = "#F8F9FB"
TEXT = "#1A1A1A"
MUTED = "#5F6368"
GREEN = "#137333"
GREEN_BG = "#E6F4EA"
BLUE_BG = "#E8F0FE"
BORDER = "#E8EAED"


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates: list[tuple[str, int | None]] = [
        ("/System/Library/Fonts/STHeiti Light.ttc", 1 if not bold else 0),
        ("/System/Library/Fonts/Supplemental/Songti.ttc", 1 if bold else 3),
        ("/Library/Fonts/Arial Unicode.ttf", None),
        ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", None),
        ("/System/Library/Fonts/Supplemental/Arial.ttf", None),
    ]
    for path, index in candidates:
        if not os.path.exists(path):
            continue
        try:
            if index is None:
                return ImageFont.truetype(path, size=size)
            return ImageFont.truetype(path, size=size, index=index)
        except Exception:
            continue
    return ImageFont.load_default()


def rounded_rect(draw: ImageDraw.ImageDraw, xy, radius: int, fill: str) -> None:
    draw.rounded_rectangle(xy, radius=radius, fill=fill)


def draw_share_glyph(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], color: str) -> None:
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = min(w, h) * 0.17
    stroke = max(2, int(min(w, h) * 0.09))

    # link nodes
    left_c = (cx - w * 0.18, cy + h * 0.08)
    right_c = (cx + w * 0.18, cy - h * 0.08)

    draw.ellipse(
        (left_c[0] - r, left_c[1] - r, left_c[0] + r, left_c[1] + r),
        outline=color,
        width=stroke,
    )
    draw.ellipse(
        (right_c[0] - r, right_c[1] - r, right_c[0] + r, right_c[1] + r),
        outline=color,
        width=stroke,
    )

    # connector
    angle = math.atan2(right_c[1] - left_c[1], right_c[0] - left_c[0])
    dx = math.cos(angle + math.pi / 2) * r * 0.75
    dy = math.sin(angle + math.pi / 2) * r * 0.75
    p1 = (left_c[0] + dx, left_c[1] + dy)
    p2 = (right_c[0] + dx, right_c[1] + dy)
    draw.line((p1, p2), fill=color, width=stroke)

    # arrow hint
    ax = cx + w * 0.24
    ay = cy - h * 0.18
    draw.polygon(
        [
            (ax, ay - h * 0.12),
            (ax + w * 0.12, ay),
            (ax, ay + h * 0.04),
        ],
        fill=color,
    )


def render_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    pad = max(1, size // 16)
    rounded_rect(draw, (pad, pad, size - pad, size - pad), radius=size // 4, fill=BLUE)

    inner_pad = size * 0.22
    draw_share_glyph(
        draw,
        (inner_pad, inner_pad, size - inner_pad, size - inner_pad),
        WHITE,
    )

    badge_r = size * 0.16
    bx, by = size - pad - badge_r * 1.1, pad + badge_r * 1.0
    draw.ellipse((bx - badge_r, by - badge_r, bx + badge_r, by + badge_r), fill=WHITE)
    font = load_font(max(8, int(size * 0.24)), bold=True)
    draw.text((bx, by), "1", fill=BLUE, font=font, anchor="mm")
    return img


def save_icons() -> None:
    for size in (16, 48, 128):
        render_icon(size).save(ICONS_DIR / f"icon{size}.png", "PNG")
    render_icon(128).save(STORE_DIR / "icon-128.png", "PNG")


def draw_popup_card(
    base: Image.Image,
    xy: tuple[int, int],
    width: int,
    title: str,
    page_title: str,
    items: list[tuple[str, str, str]],
    mode: str = "本地模板",
) -> None:
    x, y = xy
    h = 430
    draw = ImageDraw.Draw(base)
    rounded_rect(draw, (x, y, x + width, y + h), 14, WHITE)
    draw.rectangle((x, y, x + width, y + 58), fill=WHITE)
    draw.line((x, y + 58, x + width, y + 58), fill=BORDER, width=1)

    title_font = load_font(20, bold=True)
    sub_font = load_font(14)
    small_font = load_font(12)
    body_font = load_font(13)

    draw.text((x + 18, y + 16), title, fill=TEXT, font=title_font)
    badge_w = 74
    rounded_rect(draw, (x + width - badge_w - 16, y + 14, x + width - 16, y + 36), 12, BLUE_BG)
    draw.text((x + width - badge_w / 2 - 16, y + 25), mode, fill=BLUE, font=small_font, anchor="mm")
    draw.text((x + 18, y + 42), page_title, fill=MUTED, font=sub_font)

    card_y = y + 72
    for style_name, scene, text in items:
        card_h = 88
        rounded_rect(draw, (x + 14, card_y, x + width - 14, card_y + card_h), 10, WHITE)
        draw.rounded_rectangle((x + 14, card_y, x + width - 14, card_y + card_h), radius=10, outline=BORDER, width=1)
        draw.text((x + 24, card_y + 12), f"{style_name} · {scene}", fill=BLUE, font=small_font)
        rounded_rect(draw, (x + width - 74, card_y + 10, x + width - 24, card_y + 32), 6, WHITE)
        draw.rounded_rectangle((x + width - 74, card_y + 10, x + width - 24, card_y + 32), radius=6, outline=BORDER, width=1)
        draw.text((x + width - 49, card_y + 21), "复制", fill=BLUE, font=small_font, anchor="mm")
        draw.text((x + 24, card_y + 34), text, fill="#3C4043", font=body_font)
        draw.text((x + 24, card_y + 58), "https://example.com/article", fill="#80868B", font=small_font)
        card_y += card_h + 8


def screenshot_hero() -> Image.Image:
    img = Image.new("RGB", (1280, 800), BG)
    draw = ImageDraw.Draw(img)

    rounded_rect(draw, (0, 0, 1280, 800), 0, BG)
    draw.text((80, 110), "OneShare", fill=BLUE, font=load_font(28, bold=True))
    draw.text((80, 170), "一键分享，告别「这链接怎么介绍」", fill=TEXT, font=load_font(52, bold=True))
    draw.text(
        (80, 260),
        "打开网页 → 点一下 → 复制推荐语 → 粘贴到微信 / 飞书 / Slack",
        fill=MUTED,
        font=load_font(24),
    )

    pills = ["5 种分享风格", "离线可用", "链接自动去追踪", "可选 AI 增强"]
    px = 80
    for pill in pills:
        tw = draw.textlength(pill, font=load_font(18))
        rounded_rect(draw, (px, 330, px + tw + 36, 370), 18, BLUE_BG)
        draw.text((px + 18, 350), pill, fill=BLUE, font=load_font(18), anchor="lm")
        px += tw + 52

    draw_popup_card(
        img,
        (760, 120),
        380,
        "OneShare",
        "如何写好技术博客：从选题到传播",
        [
            ("朋友闲聊", "微信好友、小群", "刚刷到一篇不错的 👀 干货满满"),
            ("工作专业", "飞书 / Slack", "分享一篇关于技术写作的文章"),
            ("极简一句", "懒得打字", "如何写好技术博客，值得收藏"),
        ],
    )
    return img


def screenshot_styles() -> Image.Image:
    img = Image.new("RGB", (1280, 800), WHITE)
    draw = ImageDraw.Draw(img)
    draw.text((80, 70), "五种风格，一个场景一种语气", fill=TEXT, font=load_font(44, bold=True))
    draw.text((80, 140), "同一篇内容，针对不同聊天场景生成不同推荐语", fill=MUTED, font=load_font(22))

    styles = [
        ("朋友闲聊", "口语轻松，适合微信好友", "刚刷到一篇不错的 👀", BLUE_BG, BLUE),
        ("工作专业", "简洁得体，适合工作群", "分享一篇值得参考的文章", "#F1F3F4", TEXT),
        ("极简一句", "一句话带过，省事", "干货文章，建议收藏", "#FFF8E1", "#B06000"),
        ("安利种草", "强调亮点，有推荐感", "强烈推荐！值得反复看", GREEN_BG, GREEN),
        ("讨论开场", "抛出问题，引发回复", "你们怎么看这个观点？", "#FCE8E6", "#C5221F"),
    ]

    x0, y0 = 80, 220
    w, h = 350, 220
    gap = 24
    for i, (name, scene, sample, bg, color) in enumerate(styles):
        col = i % 3
        row = i // 3
        x = x0 + col * (w + gap)
        y = y0 + row * (h + gap)
        rounded_rect(draw, (x, y, x + w, y + h), 18, bg)
        draw.text((x + 24, y + 24), name, fill=color, font=load_font(28, bold=True))
        draw.text((x + 24, y + 68), scene, fill=MUTED, font=load_font(18))
        draw.text((x + 24, y + 130), f"「{sample}」", fill=TEXT, font=load_font(22))

    return img


def screenshot_privacy() -> Image.Image:
    img = Image.new("RGB", (1280, 800), BG)
    draw = ImageDraw.Draw(img)
    draw.text((80, 90), "隐私优先，默认离线", fill=TEXT, font=load_font(44, bold=True))
    draw.text((80, 160), "不配置 API Key 时，零网络请求，页面内容不离开浏览器", fill=MUTED, font=load_font(22))

    cards = [
        ("本地模板模式", "读取当前页标题与摘要，在浏览器内生成推荐语，不联网。"),
        ("链接自动精简", "复制时自动移除 utm、fbclid、spm 等追踪参数。"),
        ("AI 增强（可选）", "仅在你主动配置 API Key 后，将摘要发往你自选的 AI 服务。"),
    ]

    y = 250
    for title, desc in cards:
        rounded_rect(draw, (80, y, 620, y + 120), 16, WHITE)
        draw.rounded_rectangle((80, y, 620, y + 120), radius=16, outline=BORDER, width=1)
        draw.text((110, y + 24), title, fill=TEXT, font=load_font(24, bold=True))
        draw.text((110, y + 62), desc, fill=MUTED, font=load_font(18))
        y += 140

    rounded_rect(draw, (700, 220, 1180, 620), 20, WHITE)
    draw.rounded_rectangle((700, 220, 1180, 620), radius=20, outline=BORDER, width=1)
    draw.text((740, 260), "OneShare · 设置", fill=TEXT, font=load_font(24, bold=True))
    lines = [
        "API Key        ••••••••••••",
        "API Base URL   https://api.deepseek.com/v1",
        "模型名称       deepseek-chat",
        "",
        "不配置 API Key 时，使用本地模板离线生成。",
        "API Key 仅保存在本机浏览器。",
    ]
    ly = 320
    for line in lines:
        draw.text((740, ly), line, fill="#3C4043" if line else MUTED, font=load_font(18))
        ly += 34

    return img


def save_screenshots() -> None:
    screenshot_hero().save(STORE_DIR / "screenshot-01-hero.png", "PNG")
    screenshot_styles().save(STORE_DIR / "screenshot-02-styles.png", "PNG")
    screenshot_privacy().save(STORE_DIR / "screenshot-03-privacy.png", "PNG")


def main() -> None:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    STORE_DIR.mkdir(parents=True, exist_ok=True)
    save_icons()
    save_screenshots()
    print("Generated icons and store screenshots.")


if __name__ == "__main__":
    main()
