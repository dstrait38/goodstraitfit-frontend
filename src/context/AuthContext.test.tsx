import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from './AuthContext'
import * as authLib from '../lib/auth'

// Mock the auth library
vi.mock('../lib/auth', () => ({
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
}))

// Test component that uses useAuth
function TestConsumer() {
  const { isAuthenticated, user, loading, login, logout } = useAuth()

  if (loading) return <div>Loading...</div>

  return (
    <div>
      <div data-testid="authenticated">{isAuthenticated.toString()}</div>
      <div data-testid="user">{user ? user.username : 'null'}</div>
      <button onClick={() => login({ email: 'test@example.com', password: 'password' })}>
        Login
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  describe('AuthProvider', () => {
    it('provides isAuthenticated=false initially', async () => {
      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
    })

    it('restores user from sessionStorage on mount', async () => {
      const storedUser = { id: '1', username: 'testuser', email: 'test@example.com' }
      sessionStorage.setItem('user', JSON.stringify(storedUser))

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
      expect(screen.getByTestId('user')).toHaveTextContent('testuser')
    })

    it('handles corrupt sessionStorage data gracefully', async () => {
      sessionStorage.setItem('user', 'not-valid-json')

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
      expect(sessionStorage.getItem('user')).toBeNull()
    })
  })

  describe('login', () => {
    it('calls loginUser API', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }

      vi.mocked(authLib.loginUser).mockResolvedValue({
        data: { user: mockUser },
      } as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      await user.click(screen.getByRole('button', { name: 'Login' }))

      expect(authLib.loginUser).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password',
      })
    })

    it('updates user state and isAuthenticated', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }

      vi.mocked(authLib.loginUser).mockResolvedValue({
        data: { user: mockUser },
      } as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      await user.click(screen.getByRole('button', { name: 'Login' }))

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
        expect(screen.getByTestId('user')).toHaveTextContent('testuser')
      })
    })

    it('stores user in sessionStorage', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }

      vi.mocked(authLib.loginUser).mockResolvedValue({
        data: { user: mockUser },
      } as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })

      await user.click(screen.getByRole('button', { name: 'Login' }))

      await waitFor(() => {
        expect(sessionStorage.getItem('user')).toBe(JSON.stringify(mockUser))
      })
    })
  })

  describe('logout', () => {
    it('calls logoutUser API', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }
      sessionStorage.setItem('user', JSON.stringify(mockUser))

      vi.mocked(authLib.logoutUser).mockResolvedValue({} as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
      })

      await user.click(screen.getByRole('button', { name: 'Logout' }))

      expect(authLib.logoutUser).toHaveBeenCalled()
    })

    it('clears user state and isAuthenticated', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }
      sessionStorage.setItem('user', JSON.stringify(mockUser))

      vi.mocked(authLib.logoutUser).mockResolvedValue({} as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
      })

      await user.click(screen.getByRole('button', { name: 'Logout' }))

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
        expect(screen.getByTestId('user')).toHaveTextContent('null')
      })
    })

    it('removes user from sessionStorage', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }
      sessionStorage.setItem('user', JSON.stringify(mockUser))

      vi.mocked(authLib.logoutUser).mockResolvedValue({} as never)

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
      })

      await user.click(screen.getByRole('button', { name: 'Logout' }))

      await waitFor(() => {
        expect(sessionStorage.getItem('user')).toBeNull()
      })
    })

    it('clears state even if API fails', async () => {
      const user = userEvent.setup()
      const mockUser = { id: '1', username: 'testuser', email: 'test@example.com' }
      sessionStorage.setItem('user', JSON.stringify(mockUser))

      vi.mocked(authLib.logoutUser).mockRejectedValue(new Error('API Error'))

      render(
        <AuthProvider>
          <TestConsumer />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('true')
      })

      await user.click(screen.getByRole('button', { name: 'Logout' }))

      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('false')
      })
    })
  })

  describe('useAuth', () => {
    it('throws error when used outside AuthProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => {
        render(<TestConsumer />)
      }).toThrow('useAuth must be used within an AuthProvider')

      consoleSpy.mockRestore()
    })
  })
})
