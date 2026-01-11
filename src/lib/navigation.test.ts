import { describe, it, expect } from 'vitest'
import { isActivePath, NAV_ITEMS } from './navigation'

describe('isActivePath', () => {
  describe('dashboard special case', () => {
    it('returns true for /dashboard when current path is /', () => {
      expect(isActivePath('/', '/dashboard')).toBe(true)
    })

    it('returns true for /dashboard when current path is /dashboard', () => {
      expect(isActivePath('/dashboard', '/dashboard')).toBe(true)
    })
  })

  describe('prefix matching', () => {
    it('returns true when path starts with target', () => {
      expect(isActivePath('/programs/1', '/programs')).toBe(true)
      expect(isActivePath('/exercises/bench-press', '/exercises')).toBe(true)
      expect(isActivePath('/progress/weekly', '/progress')).toBe(true)
    })

    it('returns true for exact match', () => {
      expect(isActivePath('/programs', '/programs')).toBe(true)
      expect(isActivePath('/exercises', '/exercises')).toBe(true)
    })
  })

  describe('non-matching paths', () => {
    it('returns false for non-matching paths', () => {
      expect(isActivePath('/settings', '/dashboard')).toBe(false)
      expect(isActivePath('/login', '/programs')).toBe(false)
      expect(isActivePath('/history', '/progress')).toBe(false)
    })

    it('returns false when path does not start with target', () => {
      expect(isActivePath('/my-programs', '/programs')).toBe(false)
      expect(isActivePath('/program', '/programs')).toBe(false)
    })
  })
})

describe('NAV_ITEMS', () => {
  it('has 4 navigation items', () => {
    expect(NAV_ITEMS).toHaveLength(4)
  })

  it('includes expected paths', () => {
    const paths = NAV_ITEMS.map(item => item.path)
    expect(paths).toContain('/dashboard')
    expect(paths).toContain('/programs')
    expect(paths).toContain('/progress')
    expect(paths).toContain('/exercises')
  })

  it('each item has required properties', () => {
    for (const item of NAV_ITEMS) {
      expect(item).toHaveProperty('path')
      expect(item).toHaveProperty('icon')
      expect(item).toHaveProperty('desktopLabel')
      expect(item).toHaveProperty('mobileLabel')
      expect(typeof item.path).toBe('string')
      expect(typeof item.desktopLabel).toBe('string')
      expect(typeof item.mobileLabel).toBe('string')
    }
  })
})
