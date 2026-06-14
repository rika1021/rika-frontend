import type { User } from './types'

let user = $state<User | null>(null)

function init() {
  if (typeof window === 'undefined') return
  const stored = localStorage.getItem('auth_user')
  if (stored) {
    try {
      user = JSON.parse(stored)
    } catch {
      user = null
    }
  }
}

function setUser(newUser: User, token: string) {
  user = newUser
  localStorage.setItem('auth_token', token)
  localStorage.setItem('auth_user', JSON.stringify(newUser))
}

function clearUser() {
  user = null
  localStorage.removeItem('auth_token')
  localStorage.removeItem('auth_user')
}

export const auth = {
  get user() {
    return user
  },
  init,
  setUser,
  clearUser,
}
