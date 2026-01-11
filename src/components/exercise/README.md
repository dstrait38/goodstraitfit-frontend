# Exercise Type Components

This directory contains the exercise type selection and form field components for GoodStraitFit.

## Components

### ExerciseTypeSelector
Displays three clickable cards for selecting exercise type: Cardio, Timed, or Reps.

**Props:**
- `selectedType: ExerciseType | null` - Currently selected exercise type
- `onSelectType: (type: ExerciseType) => void` - Callback when user selects a type

### AdvancedToggle
A toggle button to show/hide advanced fields with a rotating arrow indicator.

**Props:**
- `showAdvanced: boolean` - Whether advanced fields are shown
- `onToggle: () => void` - Callback to toggle advanced fields

### CardioFields
Form fields for cardio exercises (distance-based).

**Required fields:**
- Distance (number)
- Distance Unit (dropdown: miles, kilometers, meters, yards)

**Basic optional fields:**
- Target Pace (text)
- Equipment (text)
- Notes (textarea)

**Advanced optional fields:**
- Target Duration (seconds)
- Heart Rate Zone (1-5)
- Incline (%)
- Resistance
- Stroke Rate
- Intervals
- Rest Between Intervals (seconds)
- Terrain (dropdown)

### TimedFields
Form fields for timed exercises (duration-based holds).

**Required fields:**
- Duration (MM:SS format, stored as seconds)

**Basic optional fields:**
- Weight (number)
- Weight Unit (dropdown: lbs, kg)
- Equipment (text)
- Notes (textarea)

**Advanced optional fields:**
- Target Reps
- Rounds
- Rest Between Rounds (seconds)
- Intensity (dropdown: low, moderate, high, max_effort)

### RepsFields
Form fields for rep-based exercises (sets and reps).

**Required fields:**
- Sets (number)
- Reps (number)

**Basic optional fields:**
- Weight (number)
- Weight Unit (dropdown: lbs, kg)
- Rest Between Sets (seconds)
- Equipment (text)
- Notes (textarea)

**Advanced optional fields:**
- Max Reps (for rep ranges like 8-12)
- Tempo (4 fields: down, pause, up, hold)
- RPE (1-10)
- Percent of Max (%)
- Drop Set (checkbox)
- Warm-up Set (checkbox)

## Usage Example

```tsx
import { useState } from 'react';
import {
  ExerciseTypeSelector,
  AdvancedToggle,
  CardioFields,
  TimedFields,
  RepsFields,
} from './components/exercise';
import type { ExerciseType } from './lib/routineBuilder';

function AddExerciseForm() {
  const [exerciseType, setExerciseType] = useState<ExerciseType | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  const renderFields = () => {
    if (!exerciseType) return null;

    const fieldProps = {
      formData,
      setFormData,
      showAdvanced,
    };

    switch (exerciseType) {
      case 'cardio':
        return <CardioFields {...fieldProps} />;
      case 'timed':
        return <TimedFields {...fieldProps} />;
      case 'reps':
        return <RepsFields {...fieldProps} />;
      default:
        return null;
    }
  };

  return (
    <form>
      <ExerciseTypeSelector
        selectedType={exerciseType}
        onSelectType={setExerciseType}
      />

      {exerciseType && (
        <>
          <input
            type="text"
            placeholder="Exercise name"
            value={(formData.name as string) || ''}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          {renderFields()}

          <AdvancedToggle
            showAdvanced={showAdvanced}
            onToggle={() => setShowAdvanced(!showAdvanced)}
          />

          <button type="submit">Add Exercise</button>
        </>
      )}
    </form>
  );
}
```

## Styling

All components use the shared `ExerciseFields.module.css` stylesheet, which follows the Apple-inspired design philosophy:

- Clean, minimal inputs with smooth transitions
- Type selector cards in a 3-column grid (stacks on mobile)
- Consistent spacing using grid layout
- Blue accent color from CSS variables (`--apple-blue`)
- Smooth fade-in animations for advanced sections
- Hover states with subtle elevation changes

## Design Philosophy

These components follow the design principles from CLAUDE.md:

- **Seamless & Unified**: Smooth transitions between states
- **Clean & Minimal**: Generous whitespace, clear visual hierarchy
- **Delightful Details**: Hover states, satisfying interactions
- **Clarity**: Always clear what fields are required vs optional
- **Premium Feel**: Polished, high-quality appearance
