# MyDay — "Apple Health calm" design brief (Nov 2026)

Audience: older adults (65–90) taking medicines on time. Many have low vision,
tremor, or little tech confidence. Calm, familiar, legible beats clever.

## Feel
Like Apple's Health / Medications app on iPhone: a soft grey grouped page,
white rounded cards, one accent colour, big clear type in the system font,
generous spacing, no decoration that doesn't help. Nothing glassy, no
gradients, no drop-shadow stacks, no emoji-as-icons.

## Tokens (default light theme)
| Token | Value | Use |
|---|---|---|
| --bg | #F2F2F7 | page (iOS grouped background) |
| --surface | #FFFFFF | cards, sheets, rows |
| --surface-2 | #F2F2F7 | inset fills, segmented track, inputs |
| --ink | #1C1C1E | primary text (16.7:1 on white) |
| --ink-soft | #545458 | secondary text (≥7:1 on white) — never lighter for text |
| --line | #E5E5EA | hairline separators inside cards |
| --line-strong | #8E8E93 | input/control outlines (3:1 non-text) |
| --primary | #0A60D0 | the one accent: primary buttons, links, active tab, focus (5.9:1 on white) |
| --primary-hover | #0850AE | |
| --primary-soft | #E8F0FC | tinted chips, selected states |
| --on-primary | #FFFFFF | |
| --success | #1E7D3A / soft #E6F4EA | "Taken", "On time" |
| --warning | #9A5B00 / soft #FFF4E0 | "Late", "Not recorded" |
| --danger | #C4271B / soft #FDECEA | remove, emergency |

Dark theme (iOS dark): --bg #000, --surface #1C1C1E, --surface-2 #2C2C2E,
--ink #FFFFFF, --ink-soft #C7C7CC, --line #38383A, --primary #4C9BFF,
--on-primary #000. Existing named themes (ocean, rose, warm, fresh, midnight,
contrast, etc.) must keep working: they only override tokens. High contrast
(`[data-theme='contrast']`, `html[data-contrast='1']`) must stay high contrast.
Text size setting (`html[data-text=...]` zoom) must keep working.

## Type (system font: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif)
| Role | Size / line-height / weight / tracking |
|---|---|
| Large title (page title) | 34px / 1.12 / 700 / -0.02em |
| Title 2 (card heading) | 22px / 1.25 / 700 / -0.01em |
| Headline (row title, medicine name) | 19px / 1.3 / 600 |
| Body | 18px / 1.5 / 400 (never below 17px for reading text) |
| Subhead / meta | 16px / 1.4 / 400, colour --ink-soft |
| Footnote / tab labels | 14px / 1.3 / 500 (minimum anywhere: 14px) |
| Section header above a card group | 15px / 600 / uppercase? NO — sentence case, --ink-soft, 0.01em |

## Shape & spacing
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40. Page side padding 16px phone, 24px tablet+.
- Card radius 20px; buttons/inputs radius 14px; chips/pills 999px.
- Cards: white, **no border, no shadow** in light mode (contrast with #F2F2F7 page is enough); a 1px --line border only in dark/contrast themes.
- Grouped lists: rows inside one card separated by inset 1px --line hairlines (start after the icon), iOS Settings style. Row min-height 56px.
- Touch targets ≥ 48px tall (primary actions 56px), ≥ 8px apart.
- Primary button: filled --primary, white 18px/600 text, 56px tall, full-width on phone for the key action. Secondary: --primary-soft fill with --primary text. Tertiary: plain --primary text button. Destructive: --danger text / soft fill.
- Inputs: 52px tall, --surface fill, 1.5px --line-strong border, 14px radius, visible label above (never placeholder-only), 3px --primary focus ring.
- Icons: existing `Icon` component line icons; inside rounded-square "app icon" tiles (36px, 10px radius, soft tint background + coloured glyph) for list rows, like iOS Settings.

## Shell
- Phone: page title as an iOS large title at top-left on --bg; Settings button top-right as a 48px plain/soft control. Bottom tab bar: white with ~0.92 opacity + backdrop blur, hairline top border, 5 tabs, icon 26px + 14px label, active = --primary colour (no pill background needed, or a very subtle soft pill), safe-area padding.
- Tablet/laptop: left sidebar like iPadOS — --surface-2/white sidebar, rows with icon + label, selected row = --primary-soft fill + --primary text. No deep-green rail.

## Motion
- Press feedback on :active (scale .98 or darker fill) in ≤100ms.
- Transitions 150–250ms ease-out, transform/opacity only. Sheets slide from bottom.
- `prefers-reduced-motion: reduce` → fades only. `prefers-reduced-transparency` → solid tab bar.

## Status language (keep the existing words; style them)
- Taken / On time → success tint pill with check icon.
- Late by …, Dose not recorded → warning tint pill. Never red for a missed dose (calm, not alarming).
- Colour never carries meaning alone: always icon + words.

## Don'ts
No glass/liquid lenses, no gradients on surfaces, no coloured page backgrounds per tab,
no text under 14px, no grey-on-grey, no hover-only affordances, no layout shift.
