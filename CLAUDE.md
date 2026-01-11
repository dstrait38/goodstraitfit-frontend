# Frontend Guidelines

See root `CLAUDE.md` for mission and standards. See `docs/ARCHITECTURE.md` for API reference.

```bash
npm run dev      # Dev server (port 5173)
npm run build    # Production build
npm run lint     # ESLint
```

---

## Component Structure

```typescript
// 1. Imports
import { useState, useEffect } from 'react';
import { Dumbbell } from 'lucide-react';
import type { SessionResponse } from '../lib/programBuilder';
import styles from '../styles/ComponentName.module.css';

// 2. Props interface
interface ComponentNameProps {
  session: SessionResponse;
  onUpdate: (id: number, name: string) => Promise<void>;
}

// 3. Default export function
export default function ComponentName({
  session,
  onUpdate,
}: ComponentNameProps) {
  const [name, setName] = useState(session.name);

  useEffect(() => {
    setName(session.name);
  }, [session.name]);

  return <div className={styles.container}>...</div>;
}
```

---

## State Management

**Local state**: `useState` for component-level state
**Context**: `AuthContext` for auth, `ThemeContext` for theme only
**Forms**: `react-hook-form` with `zod` schemas
**Server state**: Direct axios calls with useState/useEffect

```typescript
// Sync local state with props
const [name, setName] = useState(session.name);
useEffect(() => setName(session.name), [session.name]);

// Server data fetching
const [data, setData] = useState<DataType | null>(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  api.get('/endpoint').then(res => setData(res.data)).finally(() => setLoading(false));
}, []);
```

---

## CSS Modules

One `.module.css` per component. Use CSS variables, never magic numbers.

```css
.container {
  padding: var(--space-md);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);
  transition: all var(--transition-normal);
}

.container:hover {
  border-color: var(--color-border-hover);
  box-shadow: var(--shadow-card-hover);
}
```

**Class names**: camelCase (`sessionCard`, not `session-card`)
**Composition**: `className={`${styles.button} ${isActive ? styles.active : ''}`}`

---

## API Calls

```typescript
import api, { getErrorMessage } from '../lib/api';

// In component
const handleSubmit = async (data: FormData) => {
  setLoading(true);
  try {
    await api.post('/api/endpoint', data);
  } catch (err) {
    setError(getErrorMessage(err, 'Operation failed'));
  } finally {
    setLoading(false);
  }
};
```

API client handles CSRF tokens and JWT refresh automatically.

---

## Forms (react-hook-form + zod)

```typescript
// schema/ExampleSchema.ts
import { z } from 'zod';

export const exampleSchema = z.object({
  name: z.string().min(1, 'Required'),
  weight: z.number().positive().optional(),
  unit: z.enum(['lbs', 'kg']).default('lbs'),
});

export type ExampleFormData = z.infer<typeof exampleSchema>;

// Component
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const { register, handleSubmit, formState: { errors } } = useForm<ExampleFormData>({
  resolver: zodResolver(exampleSchema),
});

<input {...register('name')} />
{errors.name && <span>{errors.name.message}</span>}
```

---

## Error Handling

```typescript
import { getErrorMessage } from '../lib/api';

// Extract user-friendly message
const message = getErrorMessage(error, 'Default fallback message');

// Set in state for display
setError(message);

// Or use the hook
const { error, setError, handleError } = useFormMessages();
handleError(err, 'Failed to save');
```

---

## Icons

Lucide React only. No emojis anywhere.

```typescript
import { Dumbbell, Timer, Check, X } from 'lucide-react';

<Dumbbell size={16} className={styles.icon} />
```

---

## Key Patterns

| Pattern | Usage |
|---------|-------|
| Props | Explicit interface, never `any` |
| Callbacks | `onAction` naming, return `Promise<void>` |
| Loading | `const [loading, setLoading] = useState(true)` |
| Errors | `const [error, setError] = useState<string \| null>(null)` |
| Conditionals | `{condition && <Component />}` |
| Lists | `items.map(item => <Item key={item.id} />)` |

---

## Don'ts

- No `any` types
- No inline styles (use CSS modules)
- No magic numbers (use CSS variables)
- No emojis (use Lucide icons)
- No console.log in commits
- No prop drilling > 2 levels
