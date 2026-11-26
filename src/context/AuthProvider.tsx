import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { authApi } from '../api/authApi'
import { setHttpClientAuthToken } from '../api/httpClient'
import type { User } from '../types'
import { AuthContext } from './AuthContext'
import type { AuthContextType } from './AuthContext'

const AUTH_TOKEN_KEY = 'study_planner_auth_token'
const AUTH_USER_KEY = 'study_planner_auth_user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY)
    } catch {
      return null
    }
  })

  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = localStorage.getItem(AUTH_USER_KEY)
      return savedUser ? (JSON.parse(savedUser) as User) : null
    } catch {
      return null
    }
  })

  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Sync token with httpClient immediately
  useEffect(() => {
    setHttpClientAuthToken(token)
  }, [token])

  // Validate or refresh session on initial load
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem(AUTH_TOKEN_KEY)
      if (!savedToken) {
        setIsLoading(false)
        return
      }

      setHttpClientAuthToken(savedToken)

      try {
        const freshUser = await authApi.getMe()
        setUser(freshUser)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(freshUser))
      } catch (err) {
        console.warn('Session expired or invalid, logging out:', err)
        localStorage.removeItem(AUTH_TOKEN_KEY)
        localStorage.removeItem(AUTH_USER_KEY)
        setToken(null)
        setUser(null)
        setHttpClientAuthToken(null)
      } finally {
        setIsLoading(false)
      }
    }

    void initAuth()
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true)
    try {
      const data = await authApi.login({ username, password })

      const loggedUser: User = {
        id: data.id,
        username: data.username,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        gender: data.gender,
        image: data.image,
      }

      setToken(data.accessToken)
      setUser(loggedUser)
      setHttpClientAuthToken(data.accessToken)

      localStorage.setItem(AUTH_TOKEN_KEY, data.accessToken)
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(loggedUser))
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    setHttpClientAuthToken(null)
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)
    } catch {
      // Ignore localStorage errors
    }
  }, [])

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      logout,
    }),
    [user, token, isLoading, login, logout],
  )

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
