# SessionEditorModal - Quick Start Guide

## Fastest Way to Test

### 1. Add Import to ProgramBuilder

Open `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/pages/ProgramBuilder.tsx`

Add import at the top:
```tsx
import SessionEditorModal from '../components/SessionEditorModal';
```

### 2. Comment Out Old Modal, Add New Modal

Find the SessionDetailModal component (around line 742) and replace:

```tsx
{/* Old Modal - Commented Out for Testing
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
*/}

{/* New Modal - Testing */}
<SessionEditorModal
  session={selectedSession}
  isOpen={selectedSessionId !== null}
  onClose={() => setSelectedSessionId(null)}
  onAddExercise={handleAddExercise}
  onUpdateExercise={handleUpdateExercise}
  onDeleteExercise={handleDeleteExercise}
/>
```

### 3. Start Dev Server

```bash
cd /Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend
npm run dev
```

### 4. Test in Browser

1. Navigate to a program in the builder
2. Click on any session to open the modal
3. You should see:
   - Left panel with exercise list
   - Right panel with editor form
   - Type badges with colors (blue/teal/yellow)
   - Smooth transitions and hover states

## What to Test

### Visual Tests
- [ ] Split panel layout shows correctly
- [ ] Exercise list has colored type badges
- [ ] Selected exercise has blue border and light background
- [ ] Hover states work on exercises
- [ ] Drag handles appear on hover
- [ ] Close X button is in top-right corner
- [ ] Footer has delete (red) and save (blue gradient) buttons

### Functional Tests
- [ ] Click exercise to select it
- [ ] Form loads with exercise data
- [ ] Change exercise type
- [ ] Fill out form fields
- [ ] Click Save - changes persist
- [ ] Click Delete - exercise is removed
- [ ] Click "+ Add Exercise" - new exercise created
- [ ] Click X button - modal closes
- [ ] Click backdrop - modal closes
- [ ] Click Cancel - modal closes

### Mobile Tests
- [ ] Resize browser to < 768px
- [ ] Panels stack vertically
- [ ] Buttons stack in footer
- [ ] Scrolling works

## Expected Behavior

### On Load
- Modal opens with first exercise selected
- Left panel shows all exercises
- Right panel shows editor for first exercise

### When Selecting Exercise
- Exercise gets blue border and background
- Form updates with exercise data
- Advanced section collapses

### When Saving
- Exercise updates immediately
- Form stays on same exercise
- No close (allows quick edits)

### When Deleting
- Exercise is removed
- Next exercise is selected
- If last exercise, previous is selected
- If no exercises left, empty state shows

### When Adding
- New exercise is created
- New exercise is automatically selected
- Form loads with default values

## Common Issues

### Issue: Modal doesn't open
**Solution**: Check that `selectedSession` is not null and has exercises

### Issue: Form fields don't update
**Solution**: Verify `onUpdateExercise` handler is working and session is being refreshed

### Issue: Colors don't match mockup
**Solution**: Check that CSS variables in `index.css` match the brand colors

### Issue: Mobile layout broken
**Solution**: Check viewport meta tag in index.html and CSS media queries

## Rollback

If you need to revert to the old modal, simply uncomment the old modal code and comment out the new modal:

```tsx
{/* New Modal - Commented Out */}
{/* <SessionEditorModal ... /> */}

{/* Old Modal - Restored */}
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
```

## Next Steps After Testing

1. **Gather Feedback**: Note any UX improvements or issues
2. **Iterate on Design**: Adjust colors, spacing, or interactions as needed
3. **Add Missing Features**: Implement drag-and-drop, copy/move if required
4. **Full Replacement**: Remove old modal when ready
5. **Update Documentation**: Document any changes or discoveries

## Quick Reference

### Component Props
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

### Type Badge Colors
- 🏃 Distance: Teal (`#2DD4BF`)
- ⏱️ Timed: Yellow (`#F9C846`)
- 💪 Reps: Blue (`#1A8FE3`)

### Files Modified
- `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/pages/ProgramBuilder.tsx` (only import and component usage)

### Files Created
- `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/components/SessionEditorModal.tsx`
- `/Users/douglasstrait/development/goodstraitfit/goodstraitfit-frontend/src/styles/SessionEditorModal.module.css`

## Support

If you encounter any issues:
1. Check the console for errors
2. Verify all handlers are connected correctly
3. Review the integration guide for detailed setup
4. Check the visual spec for design details

## Time Estimate

- **Setup**: 2 minutes (add import, swap components)
- **Testing**: 10-15 minutes (thorough functional testing)
- **Iteration**: Variable (based on feedback)
