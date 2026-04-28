# CareAI Design System

Inspired by the `DESIGN.md` workflow from [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md), but tailored for a healthcare product where trust, clarity, and daily usability matter more than novelty.

## 1. Visual Theme & Atmosphere

CareAI should feel clinical but not cold. The interface is built around bright surfaces, calm blue structure, and measured green reassurance. Layout density should support real health tasks: reading records, booking appointments, uploading labs, and acting on alerts quickly.

The product should feel:

- trustworthy
- composed
- readable at a glance
- gently premium
- responsive on tablet and mobile without collapsing into clutter

Avoid overly playful gradients, neon accents, or generic startup-dashboard chrome.

## 2. Color Palette & Roles

| Token | Hex | Role |
| --- | --- | --- |
| `primary` | `#155EEF` | Main CTA, active nav, focus ring |
| `primary-strong` | `#0F4CD6` | Button depth, hover state |
| `accent` | `#12B76A` | Positive actions, wellness indicators |
| `ink` | `#0F172A` | Main headings and dense text |
| `ink-soft` | `#334155` | Secondary content |
| `muted` | `#64748B` | Metadata, helper copy |
| `surface` | `rgba(255,255,255,0.88)` | Main floating panels |
| `surface-strong` | `#FFFFFF` | Inputs and elevated cards |
| `surface-muted` | `#F8FBFF` | Soft sub-panels |
| `line` | `#D9E2EF` | Borders and separators |
| `success` | `#12B76A` | Positive state |
| `warning` | `#F79009` | Follow-up needed |
| `danger` | `#D92D20` | Critical and destructive states |

## 3. Typography Rules

- Display font: `Space Grotesk`
- UI/body font: `Plus Jakarta Sans`
- Large page headings use the display font with tight tracking
- Forms, tables, and medical details use the sans font for clarity
- Small metadata uses uppercase sparingly and only for labels, never for long copy

Hierarchy:

- Page title: 36-44px, display, bold
- Section title: 24-28px, display, bold
- Card heading: 16-20px, sans or display depending on emphasis
- Body copy: 14-16px, sans
- Metadata: 11-12px, bold, uppercase only when short

## 4. Component Stylings

Buttons:

- Primary buttons are deep blue gradients with subtle lift and strong contrast
- Secondary buttons are white with blue-gray borders
- Destructive actions use white or soft rose surfaces until explicit confirmation

Cards:

- Rounded 24-28px corners
- Frosted white panels over a pale ambient background
- Soft shadows, never harsh black shadows
- Cards should group tasks cleanly rather than become decorative containers

Inputs:

- Light filled background
- Visible focus state using a blue outer ring
- Comfortable height for touch targets
- Validation should be obvious and plain-language

Navigation:

- Desktop uses a left rail with clear active states
- Mobile collapses to a bottom or compact top navigation pattern
- Navigation labels should be visible, not hover-only

Status:

- Scheduled and informational states use blue
- Positive/healthy states use green
- Attention states use amber
- Dangerous states use red

## 5. Layout Principles

- Prefer a wide but breathable content canvas
- Use 24-32px spacing on desktop and 16-20px on mobile
- Keep related actions inside the same surface when possible
- Reserve full-width hero sections for dashboards and onboarding only
- Long forms should progress in steps or grouped sections rather than one dense wall

## 6. Depth & Elevation

- Page background uses soft radial ambient gradients
- Primary panels float slightly above the background
- Elevated actionable surfaces may use a stronger shadow and subtle hover lift
- Avoid stacking too many borders and shadows at once

## 7. Do's and Don'ts

Do:

- prioritize readability over flourish
- use icons as navigational support, not as the only label
- make health metrics feel calm and interpretable
- keep alert styles serious and high-contrast

Don't:

- hide critical actions behind hover-only interactions
- rely on dark mode styling if the page is not fully designed for it
- mix multiple visual languages on the same screen
- use purple-heavy generic SaaS styling

## 8. Responsive Behavior

- Desktop: left rail plus top header
- Tablet: compact left rail or condensed header actions
- Mobile: single-column content, visible nav labels, large touch targets
- Data cards should stack without horizontal overflow
- Booking and intake flows should remain usable with one thumb

## 9. Agent Prompt Guide

Use prompts like:

- "Build this page in the CareAI design system defined in `DESIGN.md`: bright clinical surfaces, Space Grotesk headings, Plus Jakarta Sans body text, deep blue CTA accents, green wellness indicators, and responsive healthcare dashboard spacing."
- "Refactor this component to use the CareAI design system: surface cards, soft ambient page background, accessible form fields, and clear mobile-first hierarchy."
