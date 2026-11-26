import { httpClient } from './httpClient'
import type { User } from '../types'

export type LoginResponse = {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  image: string
  accessToken: string
  refreshToken: string
}

export type RefreshTokenResponse = {
  accessToken: string
  refreshToken: string
}

export const authApi = {
  async login(credentials: { username: string; password: string }): Promise<LoginResponse> {
    return httpClient.post<LoginResponse>('/auth/login', credentials)
  },

  async getMe(signal?: AbortSignal): Promise<User> {
    return httpClient.get<User>('/auth/me', { signal })
  },

  async refresh(refreshToken: string): Promise<RefreshTokenResponse> {
    return httpClient.post<RefreshTokenResponse>('/auth/refresh', {
      refreshToken,
      expiresInMins: 30,
    })
  },
}
