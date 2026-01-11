# SessionEditorModal - Visual Specification

## Layout Structure

```
┌─────────────────────────────────────────────────────────────────┐
│                       Backdrop (blur: 4px)                       │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                 Modal (max-width: 1200px)                  │  │
│  │  ┌──────────────┬──────────────────────────────────────┐  │  │
│  │  │              │                                   [X]  │  │  │
│  │  │  Left Panel  │            Right Panel                │  │  │
│  │  │   (280px)    │              (flex)                   │  │  │
│  │  │              │                                        │  │  │
│  │  │  ┌────────┐  │  ┌──────────────────────────────────┐ │  │  │
│  │  │  │Exercise│  │  │      Exercise Name Input         │ │  │  │
│  │  │  │  List  │  │  └──────────────────────────────────┘ │  │  │
│  │  │  │        │  │  ┌──────────────────────────────────┐ │  │  │
│  │  │  │   [💪] │  │  │   Exercise Type Selector (3)     │ │  │  │
│  │  │  │   [🏃] │  │  │   [Distance] [Timed] [Reps]      │ │  │  │
│  │  │  │   [⏱️] │  │  └──────────────────────────────────┘ │  │  │
│  │  │  │        │  │  ┌──────────────────────────────────┐ │  │  │
│  │  │  └────────┘  │  │      Type-Specific Fields        │ │  │  │
│  │  │              │  │      (Cardio/Timed/Reps)         │ │  │  │
│  │  │  ┌────────┐  │  └──────────────────────────────────┘ │  │  │
│  │  │  │  + Add │  │  ┌──────────────────────────────────┐ │  │  │
│  │  │  │Exercise│  │  │      Advanced Toggle             │ │  │  │
│  │  │  └────────┘  │  └──────────────────────────────────┘ │  │  │
│  │  │              │  ┌──────────────────────────────────┐ │  │  │
│  │  │              │  │ [Delete] [Cancel] [Save Exercise]│ │  │  │
│  │  │              │  └──────────────────────────────────┘ │  │  │
│  │  └──────────────┴──────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Measurements

### Modal
- **Max Width**: 1200px
- **Max Height**: 90vh
- **Border Radius**: 20px
- **Padding**: 0 (panels have their own padding)
- **Box Shadow**: `0 24px 48px rgba(15, 23, 42, 0.2)`

### Left Panel
- **Width**: 280px (fixed)
- **Background**: `var(--gray-50)` (#F8FAFC)
- **Border Right**: 1px solid `var(--gray-200)` (#E2E8F0)
- **Padding**: 24px
- **Overflow**: auto (vertical scroll)

### Right Panel
- **Width**: flex (remaining space)
- **Background**: white
- **Padding**: 32px
- **Overflow**: auto (vertical scroll)

### Exercise List Item
- **Background**: white
- **Border**: 2px solid transparent
- **Border Radius**: 12px
- **Padding**: 12px
- **Gap**: 8px between items
- **Transition**: all 0.2s ease

#### Selected State
- **Border Color**: `var(--brand-blue)` (#1A8FE3)
- **Background**: `var(--brand-blue-light)` (#E8F4FC)
- **Box Shadow**: `0 4px 12px rgba(26, 143, 227, 0.2)`

#### Hover State
- **Border Color**: `var(--gray-300)` (#CBD5E1)
- **Box Shadow**: `0 2px 8px rgba(15, 23, 42, 0.04)`

### Type Badge
- **Padding**: 4px 8px
- **Border Radius**: 6px
- **Font Size**: 11px
- **Font Weight**: 600
- **Text Transform**: uppercase
- **Letter Spacing**: 0.025em

#### Type-Specific Colors
| Type | Background | Color |
|------|------------|-------|
| Distance | `rgba(45, 212, 191, 0.12)` | `#2DD4BF` |
| Timed | `#FEF7E0` | `#F9C846` |
| Reps | `#E8F4FC` | `#1A8FE3` |

### Drag Handle
- **Font Size**: 14px
- **Color**: `var(--gray-400)` (#94A3B8)
- **Opacity**: 0 (default), 1 (on hover)
- **Cursor**: grab
- **Transition**: opacity 0.2s ease

### Close Button
- **Size**: 32px × 32px
- **Position**: absolute, top: 24px, right: 24px
- **Background**: `var(--gray-100)` (#F1F5F9)
- **Border Radius**: 8px
- **Font Size**: 24px
- **Line Height**: 1
- **Hover Background**: `var(--gray-200)` (#E2E8F0)

### Footer
- **Padding Top**: 24px
- **Margin Top**: 24px
- **Border Top**: 1px solid `var(--gray-200)` (#E2E8F0)
- **Display**: flex, space-between

### Buttons

#### Delete Button (Red Outline)
- **Background**: white
- **Border**: 2px solid `var(--brand-error)` (#EF4444)
- **Color**: `var(--brand-error)` (#EF4444)
- **Padding**: 10px 20px
- **Border Radius**: 10px
- **Font Size**: 14px
- **Font Weight**: 600
- **Hover Background**: `rgba(239, 68, 68, 0.1)`

#### Cancel Button (Outline)
- **Background**: white
- **Border**: 1px solid `var(--gray-300)` (#CBD5E1)
- **Color**: `var(--color-text-primary)` (#1E293B)
- **Padding**: 10px 24px
- **Border Radius**: 10px
- **Font Size**: 14px
- **Font Weight**: 600
- **Hover Background**: `var(--gray-100)` (#F1F5F9)

#### Save Button (Blue Gradient)
- **Background**: `linear-gradient(135deg, #1A8FE3 0%, #1577C2 100%)`
- **Border**: none
- **Color**: white
- **Padding**: 10px 24px
- **Border Radius**: 10px
- **Font Size**: 14px
- **Font Weight**: 600
- **Box Shadow**: `0 4px 14px rgba(26, 143, 227, 0.25)`
- **Hover Box Shadow**: `0 6px 20px rgba(26, 143, 227, 0.35)`
- **Hover Transform**: `translateY(-1px)`

### Add Exercise Button
- **Width**: 100%
- **Padding**: 12px
- **Background**: white
- **Border**: 2px dashed `var(--gray-300)` (#CBD5E1)
- **Border Radius**: 10px
- **Color**: `var(--brand-blue)` (#1A8FE3)
- **Font Size**: 14px
- **Font Weight**: 600
- **Hover Border Color**: `var(--brand-blue)` (#1A8FE3)
- **Hover Background**: `var(--brand-blue-light)` (#E8F4FC)

## Typography

### Panel Title
- **Font Size**: 18px
- **Font Weight**: 600
- **Color**: `var(--color-text-primary)` (#1E293B)
- **Margin Bottom**: 16px

### Exercise Name (List Item)
- **Font Size**: 14px
- **Font Weight**: 600
- **Color**: `var(--color-text-primary)` (#1E293B)
- **Margin Bottom**: 4px

### Exercise Summary (List Item)
- **Font Size**: 13px
- **Color**: `var(--color-text-secondary)` (#64748B)

### Form Label
- **Font Size**: 14px
- **Font Weight**: 600
- **Color**: `var(--color-text-primary)` (#1E293B)

## Spacing

- **Panel Padding**: 24px (left), 32px (right)
- **Form Group Gap**: 20px
- **Exercise List Gap**: 8px
- **Footer Gap**: 12px
- **Type Badge Gap**: 4px

## Transitions

All transitions use `var(--transition-normal)` = `0.2s ease`

- Border color
- Background color
- Box shadow
- Opacity
- Transform

## Responsive Breakpoints

### Mobile (< 768px)
- **Modal**: Flex direction changes to column
- **Left Panel**: Width 100%, max-height 200px, border-bottom instead of border-right
- **Right Panel**: Padding 24px, full width
- **Editor Form**: Padding-right 0, padding-top 40px (space for close button)
- **Footer**: Flex direction column, all buttons full width

## Z-Index Layers

- **Backdrop**: 1000
- **Modal**: inherits from backdrop
- **Close Button**: relative positioning within modal

## Accessibility

- **Backdrop Click**: Closes modal
- **ESC Key**: Not implemented (can be added)
- **Tab Order**: Natural flow (left to right, top to bottom)
- **Focus States**: Blue outline on inputs/buttons

## Color Palette Reference

```css
/* Brand Colors */
--brand-blue: #1A8FE3
--brand-blue-dark: #1577C2
--brand-blue-light: #E8F4FC
--brand-yellow: #F9C846
--brand-yellow-light: #FEF7E0
--brand-teal: #2DD4BF
--brand-teal-light: rgba(45, 212, 191, 0.12)
--brand-error: #EF4444

/* Gray Scale */
--gray-50: #F8FAFC
--gray-100: #F1F5F9
--gray-200: #E2E8F0
--gray-300: #CBD5E1
--gray-400: #94A3B8
--gray-500: #64748B
--gray-600: #475569
--gray-700: #334155
--gray-800: #1E293B

/* Semantic */
--color-text-primary: #1E293B
--color-text-secondary: #64748B
--color-text-tertiary: #94A3B8
--color-border-default: #E2E8F0
--color-border-hover: #CBD5E1
--color-bg-subtle: #F8FAFC
```

## Animation Timing

- **Fast**: 0.15s (hover feedback)
- **Normal**: 0.2s (state changes, most transitions)
- **Slow**: 0.3s (modal open/close - not yet implemented)

## Notes

- All measurements use CSS custom properties where available
- Border radius follows a consistent scale (6px, 8px, 10px, 12px, 20px)
- Shadows are subtle and use brand colors for blue elements
- Hover states provide clear visual feedback
- Mobile layout prioritizes vertical scrolling over horizontal space
