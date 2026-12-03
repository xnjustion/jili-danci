# -*- coding: utf-8 -*-
"""
生成电工分类扁平彩色 SVG 图标，落 server/public/electric-icons/。
风格：白底、圆角方形彩色线稿、主体图形 + 闪电/符号点缀，与参考图一致。
每个图标 120x120，viewBox 0 0 120 120。
"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'electric-icons')
os.makedirs(OUT, exist_ok=True)

# 图标定义：文件名 -> (主色, 副色, 内部 svg body)
# body 在 120 画布内绘制，stroke 主色，fill 用副色/浅底
def svg(color, body, fill='none'):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
<rect x="6" y="6" width="108" height="108" rx="22" fill="#F4F8FC"/>
<g fill="{fill}" stroke="{color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{body}</g>
</svg>'''

ICONS = {}

# 1 弱电系统工程（青绿色：监控摄像头 + 电波）
ICONS['weak-current'] = ('#16B39A',
  # 摄像头机身
  '<path d="M28 52 L72 40 L72 70 L28 64 Z" /><circle cx="40" cy="58" r="6" fill="#16B39A" stroke="none"/>'
  '<path d="M72 44 L88 36 M72 66 L88 74" /><path d="M92 44 q10 16 0 32" fill="none" stroke-width="4"/>'
  '<path d="M28 64 L28 78 M22 78 L34 78" fill="none" stroke-width="4"/>')

# 2 家用水电施工（红色：插头）
ICONS['home-water'] = ('#EF4444',
  '<rect x="38" y="34" width="44" height="40" rx="10" />'
  '<path d="M50 34 V24 M70 34 V24" stroke-width="5"/>'
  '<path d="M60 74 V92 M48 92 L72 92" stroke-width="5"/>'
  '<path d="M50 52 h20 M50 62 h20" stroke-width="4" stroke="#EF4444"/>')

# 3 家用电器维修（红色：洗衣机/家电 + 扳手）
ICONS['appliance'] = ('#E8544B',
  '<rect x="32" y="30" width="56" height="60" rx="10" />'
  '<circle cx="60" cy="62" r="16" fill="#fff"/>'
  '<circle cx="60" cy="62" r="6" fill="#E8544B" stroke="none"/>'
  '<path d="M44 40 h10" stroke-width="4"/>'
  '<path d="M76 38 l6 6 -8 8 -6 -6 z" fill="#E8544B" stroke="none"/>')

# 4 工业电力工程（蓝色：厂房 + 闪电）
ICONS['industrial'] = ('#2F7FE3',
  '<path d="M26 86 V54 L46 42 L46 54 L66 42 L66 54 L94 54 V86 Z" />'
  '<path d="M26 86 H94" stroke-width="5"/>'
  '<path d="M62 58 L54 72 h8 l-4 12 12 -16 h-8 z" fill="#FFC531" stroke="#2F7FE3" stroke-width="3"/>')

# 5 高压电工基础（深蓝：电压仪表 + 闪电）
ICONS['high-voltage'] = ('#3E6FD6',
  '<rect x="34" y="30" width="52" height="44" rx="8" />'
  '<path d="M44 60 a16 16 0 0 1 32 0" fill="none" stroke-width="4"/>'
  '<circle cx="60" cy="60" r="3" fill="#3E6FD6" stroke="none"/>'
  '<path d="M52 74 L48 90 M68 74 L72 90" stroke-width="4"/>'
  '<path d="M60 38 L56 48 h6 l-3 8 8 -11 h-6 z" fill="#FFC531" stroke="none"/>')

# 6 电子电路基础（青蓝：芯片）
ICONS['circuit'] = ('#1FA9B8',
  '<rect x="38" y="38" width="44" height="44" rx="6" />'
  '<rect x="52" y="52" width="16" height="16" rx="3" fill="#1FA9B8" stroke="none"/>'
  '<path d="M48 38 V28 M60 38 V28 M72 38 V28 M48 82 V92 M60 82 V92 M72 82 V92" stroke-width="4"/>'
  '<path d="M38 48 H28 M38 60 H28 M38 72 H28 M82 48 H92 M82 60 H92 M82 72 H92" stroke-width="4"/>')

# 7 电气部件图册（蓝色：图册/书 + 元件）
ICONS['parts'] = ('#2F7FE3',
  '<rect x="30" y="34" width="60" height="52" rx="6" />'
  '<path d="M30 46 H90" stroke-width="4"/>'
  '<path d="M42 60 h16 M62 60 h16 M42 70 h10" stroke-width="4"/>')

# 8 电气安全防护（橙色盾牌 + 闪电）
ICONS['safety'] = ('#F59E0B',
  '<path d="M60 26 L88 36 V58 C88 74 76 86 60 92 C44 86 32 74 32 58 V36 Z" />'
  '<path d="M62 42 L52 62 h8 l-4 16 14 -20 h-9 z" fill="#F59E0B" stroke="none"/>')

# 9 电缆线径公式（绿色：线缆截面/方格）
ICONS['cable-size'] = ('#18A058',
  '<rect x="32" y="32" width="56" height="56" rx="8" />'
  '<rect x="42" y="42" width="16" height="16" rx="3" fill="#18A058" stroke="none"/>'
  '<rect x="62" y="42" width="16" height="16" rx="3" />'
  '<rect x="42" y="62" width="16" height="16" rx="3" />'
  '<rect x="62" y="62" width="16" height="16" rx="3" fill="#18A058" stroke="none"/>')

# 10 电机常用知识（蓝色：电机/书本）
ICONS['motor'] = ('#2F7FE3',
  '<path d="M30 38 Q60 28 90 38 V82 Q60 72 30 82 Z" />'
  '<path d="M30 38 V82" stroke-width="5"/>'
  '<circle cx="60" cy="58" r="10" fill="#2F7FE3" stroke="none"/>'
  '<path d="M60 52 v12 M54 58 h12" stroke="#fff" stroke-width="3"/>')

# 11 电工考试习题（绿色：试卷 + 对勾）
ICONS['exam'] = ('#16B39A',
  '<rect x="36" y="28" width="48" height="64" rx="6" />'
  '<path d="M46 42 h28 M46 52 h20" stroke-width="4"/>'
  '<path d="M46 64 l8 8 14 -14" fill="none" stroke-width="5"/>')

# 12 电工技术基础（蓝色：原子/电路 + 闪电）
ICONS['basic'] = ('#2F7FE3',
  '<circle cx="60" cy="60" r="6" fill="#2F7FE3" stroke="none"/>'
  '<ellipse cx="60" cy="60" rx="26" ry="11" fill="none" stroke-width="4"/>'
  '<ellipse cx="60" cy="60" rx="26" ry="11" fill="none" stroke-width="4" transform="rotate(60 60 60)"/>'
  '<ellipse cx="60" cy="60" rx="26" ry="11" fill="none" stroke-width="4" transform="rotate(-60 60 60)"/>')

# 13 电工规程标准（橙色：清单本 + 印章/星）
ICONS['standard'] = ('#E8833A',
  '<rect x="34" y="30" width="52" height="60" rx="6" />'
  '<path d="M46 46 h28 M46 56 h20 M46 66 h20" stroke-width="4"/>'
  '<path d="M70 70 l4 8 8 1 -6 6 2 9 -8 -5 -8 5 2 -9 -6 -6 8 -1 z" fill="#E8833A" stroke="none"/>')

# 14 低压电工基础（橙色：电表/电池 + 闪电）
ICONS['low-voltage'] = ('#E8743B',
  '<rect x="34" y="36" width="52" height="40" rx="8" />'
  '<path d="M48 36 V28 M72 36 V28" stroke-width="5"/>'
  '<path d="M62 44 L54 60 h8 l-4 12 12 -16 h-8 z" fill="#E8743B" stroke="none"/>'
  '<path d="M46 76 V88 M74 76 V88" stroke-width="4"/>')

# 15 测量工具仪器（蓝色：万用表/仪表）
ICONS['meter'] = ('#3E6FD6',
  '<rect x="36" y="30" width="48" height="60" rx="10" />'
  '<circle cx="60" cy="50" r="12" fill="#fff"/>'
  '<path d="M60 50 l6 -6" stroke-width="4"/>'
  '<path d="M48 70 h24 M48 78 h16" stroke-width="4"/>')

for name, (color, body) in ICONS.items():
    with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as f:
        f.write(svg(color, body))

print('generated', len(ICONS), 'icons ->', OUT)
