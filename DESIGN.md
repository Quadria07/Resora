# Resora Design System

## Mode and Direction
- **Primary Mode:** Operate (financial assessment intake, scenario comparison, and reviewer underwriting queue).
- **Visual Tone:** Restrained fintech clarity with a natural resource-efficiency accent. High contrast, tabular numerals, zero decorative gradients or glassmorphism.

## Color Tokens
- `--bg-page`: `#F7F8F6` (Warm Alabaster canvas)
- `--bg-surface`: `#FFFFFF` (Card and table surface)
- `--bg-subtle`: `#EFF2EE` (Table headers, secondary panels)
- `--border-default`: `#D9E0D8` (1px hairline borders)
- `--text-primary`: `#141E1A` (Headings, monetary figures, primary copy)
- `--text-secondary`: `#4A5A53` (Labels, metadata, helper copy, >= 4.5:1 contrast)
- `--brand-primary`: `#0F4C3A` (Primary CTAs, active navigation)
- `--brand-hover`: `#0A3629` (Primary hover state)
- `--accent-amber`: `#B45309` (Energy/fuel highlights, `EQUIPMENT_QUOTE` tag, `NEEDS_INFO`)

## Semantic Status Tokens
- **Recommended / Positive:** Text `#14532D`, Fill `#DCFCE7`, Border `#BBF7D0`
- **Caution / Needs Info:** Text `#92400E`, Fill `#FEF3C7`, Border `#FDE68A`
- **Risk / Declined:** Text `#991B1B`, Fill `#FEE2E2`, Border `#FECACA`
- **Benchmark Context:** Text `#1E3A5F`, Fill `#E0ECFA`, Border `#BFDBFE`

## Typography and Craft Rules
- UI font: `Inter` or `Plus Jakarta Sans` (body measure 65 to 75ch).
- Numeric figures (currency, DSCR, kWh, liters): `JetBrains Mono` or `font-variant-numeric: tabular-nums`.
- No emoji icons; use `lucide-react` with consistent `1.75` stroke width.
- Every interactive control must define `hover`, `focus-visible`, `active`, and `disabled` states.
- Every data figure displays a provenance badge (`USER_PROVIDED`, `EQUIPMENT_QUOTE`, `BENCHMARK_CONTEXT`, or `PROJECTED`).

