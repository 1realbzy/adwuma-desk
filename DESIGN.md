# Adwuma Desk design system

Adwuma Desk uses a dark-first product system: a pure black canvas, off-white type, hairline borders, and accent colors that communicate state. Decoration stays quiet so fees, consent, and office status stay readable.

## Principles

1. Dark-first. The page canvas is black. Surfaces lift with translucent gray, not with light paper.
2. Sharp contrast between black and light.
3. Precision and focus over decoration.
4. Accent colors communicate state, not style.
5. Simple, stable, intentional forms.
6. Sentence case everywhere: headings, buttons, labels, and navigation.

## Color

| Token | Value | Role |
| --- | --- | --- |
| Canvas | `#000000` | Page background, with a soft radial glow at the top |
| Surface | `#16171AEB` / `rgba(22, 23, 26, 0.92)` | Cards, panels, chat shell |
| Glass | `linear-gradient(96deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.10) 100%)` | Elevated glass with `backdrop-filter: blur(20px)` |
| Hairline | `rgba(255,255,255,0.10)` | Default border |
| Hairline hover | `rgba(255,255,255,0.22)` | Hover and focus-adjacent borders |
| Foreground | `#FDFDFD` | Primary text |
| Secondary | `#FDFEFFA6` / `rgba(253,254,255,0.65)` | Supporting text |
| Muted | `rgba(253,254,255,0.45)` | Captions only |
| Title gradient | `linear-gradient(97deg, #ffffff 30%, rgba(255,255,255,0.55) 100%)` | Hero title |

### State

Accent colors mark status. They are not decoration.

| State | Background | Foreground | Border |
| --- | --- | --- | --- |
| Success, checked, verified | `#22FF991E` | `#46FEA5D4` | `rgba(70,254,165,0.25)` |
| Caution, pending, privacy | `#FA820022` | `#FFCA16` | `rgba(255,202,22,0.25)` |
| Interactive, asking now, info | `#0077FF3A` | `#70B8FF` | `rgba(112,184,255,0.28)` |
| Critical, irreversible | `#FF173F2D` | `#FF9592` | `rgba(255,149,146,0.28)` |

Office desks keep a thin accent only as an identifier: ORC green, GRA amber, assembly blue, SSNIT rose. The rest of each office page stays on the same black canvas.

## Typography

| Role | Font | Notes |
| --- | --- | --- |
| Body, headings, buttons, labels, nav | Inter | Sentence case. Headings use weight 500. |
| Fees, codes, protocol badges, share logs | JetBrains Mono | Never for titles or body copy. |

Hero titles use the white-to-translucent title gradient. Do not set titles in monospace.

## Surfaces and controls

- Cards: `padding: 20px 24px`, `border-radius: 14px`, `1px solid rgba(255,255,255,0.10)`.
- No native `fieldset` / `legend` chrome. Grouped fields use a labelled card.
- Inputs and selects: height `40px`, padding `0 12px`, radius `10px`, background `rgba(255,255,255,0.04)`, border `1px solid rgba(255,255,255,0.12)`, text `#FDFDFD`.
- Focus: border `rgba(112,184,255,0.6)`, ring `0 0 0 3px rgba(0,119,255,0.18)`, 150ms transition.
- Forms use a two-column grid on desktop and one column on small screens.
- Primary button: background `#FDFDFD`, text `#000000`, weight 500, radius `10px`.
- Secondary button: background `rgba(255,255,255,0.06)`, border `1px solid rgba(255,255,255,0.14)`, text `#FDFDFD`.
- Privacy notice: inline amber callout, not a pale filled box.
- Chat (`#agent-app`) uses the same black and elevated surfaces. No white chat panel on the dark page.

## Layout

- Content width stays near 1240px with 16px side gutters.
- Scenario cards, the four-office pipeline, chat, and the verified summary share the same card language.
- Desktop review sizes: 1440×900 and 1280×800. Mobile stacks to one column with no horizontal overflow.
