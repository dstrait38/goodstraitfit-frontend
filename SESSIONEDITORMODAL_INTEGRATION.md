# SessionEditorModal Integration Guide

## Overview

The new `SessionEditorModal` component is a redesigned session/exercise editor modal with a modern split-panel layout following Apple's Human Interface Guidelines.

## Key Features

- **Split Panel Layout**: Left panel (280px) shows exercise list, right panel shows editor form
- **Brand Colors**: Uses brand blue (#1A8FE3), teal (#2DD4BF), and yellow (#F9C846) with proper contrast
- **Type Selector**: Three card options with colored backgrounds when active
- **Inline Editing**: Click any exercise to edit in the right panel
- **Smooth Transitions**: Blur backdrop (4px), hover states, selection states
- **Responsive**: Mobile-friendly with stacked layout on small screens

## Visual Design

### Exercise List (Left Panel)
- Drag handles (⋮⋮) appear on hover
- Type badges with colored backgrounds:
  - Distance (🏃): Teal background
  - Timed (⏱️): Yellow background
  - Reps (💪): Blue background
- Selected exercise has blue border and blue-light background
- Exercise summary shows key metrics (e.g., "3 × 10 @ 275 lbs")

### Editor Form (Right Panel)
- Exercise name input with autocomplete
- Type selector cards with icons and descriptions
- Grouped fields in gray cards (Required, Optional, Advanced)
- Tempo input as unified 4-column input (Down/Pause/Up/Hold)
- Footer with delete (red outline) and save (blue gradient) buttons

## Integration with ProgramBuilder

### Option 1: Replace SessionDetailModal (Recommended)

```tsx
// In ProgramBuilder.tsx

// Replace import
- import SessionDetailModal from '../components/SessionDetailModal';
+ import SessionEditorModal from '../components/SessionEditorModal';

// Replace component usage (around line 742)
- <SessionDetailModal
+ <SessionEditorModal
    session={selectedSession}
    isOpen={selectedSessionId !== null}
    onClose={() => setSelectedSessionId(null)}
-   allWeeks={program.weeks}
-   onUpdateSession={handleUpdateSession}
    onAddExercise={handleAddExercise}
    onUpdateExercise={handleUpdateExercise}
    onDeleteExercise={handleDeleteExercise}
-   onMoveExerciseUp={handleMoveExerciseUp}
-   onMoveExerciseDown={handleMoveExerciseDown}
-   onMoveExerciseToSession={handleMoveExerciseToSession}
-   onCopyExerciseToSession={handleCopyExerciseToSession}
  />
```

**Note**: The new modal has a simplified API and doesn't require:
- `allWeeks` prop
- `onUpdateSession` prop
- Exercise reorder/copy handlers (these can be added later if needed)

### Option 2: Side-by-side Toggle (For Testing)

```tsx
// In ProgramBuilder.tsx

import SessionDetailModal from '../components/SessionDetailModal';
import SessionEditorModal from '../components/SessionEditorModal';

// Add state
const [useNewModal, setUseNewModal] = useState(false);

// Add toggle button in UI
<button onClick={() => setUseNewModal(!useNewModal)}>
  Use {useNewModal ? 'Old' : 'New'} Modal
</button>

// Conditional rendering
{useNewModal ? (
  <SessionEditorModal
    session={selectedSession}
    isOpen={selectedSessionId !== null}
    onClose={() => setSelectedSessionId(null)}
    onAddExercise={handleAddExercise}
    onUpdateExercise={handleUpdateExercise}
    onDeleteExercise={handleDeleteExercise}
  />
) : (
  <SessionDetailModal
    session={selectedSession}
    isOpen={selectedSessionId !== null}
    onClose={() => setSelectedSessionId(null)}
    allWeeks={program.weeks}
    onUpdateSession={handleUpdateSession}
    onAddExercise={handleAddExercise}
    onUpdateExercise={handleUpdateExercise}
    onDeleteExercise={handleDeleteExercise}
    onMoveExerciseUp={handleMoveExerciseUp}
    onMoveExerciseDown={handleMoveExerciseDown}
    onMoveExerciseToSession={handleMoveExerciseToSession}
    onCopyExerciseToSession={handleCopyExerciseToSession}
  />
)}
```

## CSS Variables Used

The modal uses existing CSS variables from `src/index.css`:

```css
/* Brand Colors */
--brand-blue: #1A8FE3
--brand-blue-dark: #1577C2
--brand-blue-light: #E8F4FC
--brand-yellow: #F9C846
--brand-yellow-light: #FEF7E0
--brand-teal: #2DD4BF
--brand-teal-light: rgba(45, 212, 191, 0.12)

/* Gray Scale */
--gray-50 through --gray-800

/* Shadows */
--shadow-modal: 0 24px 48px rgba(15, 23, 42, 0.2)
--shadow-blue: 0 4px 14px rgba(26, 143, 227, 0.25)
--shadow-blue-hover: 0 6px 20px rgba(26, 143, 227, 0.35)

/* Transitions */
--transition-normal: 0.2s ease
```

## Component API

```tsx
interface SessionEditorModalProps {
  session: SessionResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateExercise: (exerciseId: number, data: UpdateExerciseRequest) => Promise<void>;
  onDeleteExercise: (exerciseId: number) => Promise<void>;
  onAddExercise: (sessionId: number) => Promise<void>;
}
```

## Current Limitations

1. **No drag-and-drop reordering**: Exercise reordering is not yet implemented in the new modal
2. **No copy/move operations**: Exercise copy/move to other sessions is not yet implemented
3. **No session name editing**: Session name editing is not included (can be added if needed)

These features can be added incrementally if required.

## Testing Checklist

- [ ] Modal opens when clicking a session
- [ ] Exercise list shows all exercises with correct type badges
- [ ] Clicking an exercise loads it in the editor
- [ ] Type selector switches exercise type
- [ ] Form fields update correctly
- [ ] Save button persists changes
- [ ] Delete button removes exercise and selects next one
- [ ] Add Exercise button creates new exercise
- [ ] Close button (X) closes modal
- [ ] Clicking backdrop closes modal
- [ ] Autocomplete suggests exercises from history
- [ ] Advanced toggle shows/hides advanced fields
- [ ] Mobile layout stacks panels vertically

## Files Created

- `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/components/SessionEditorModal.tsx`
- `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/styles/SessionEditorModal.module.css`

## Next Steps

1. Test the modal in isolation
2. Integrate with ProgramBuilder (Option 2 for testing)
3. Gather feedback on UX/design
4. Add drag-and-drop reordering if needed
5. Add copy/move operations if needed
6. Replace old modal completely (Option 1)
