import { describe, expect, it } from 'vitest'
import { authErrorMessage } from './authErrors'

describe('authErrorMessage', () => {
  it('traduce enlace usado o expirado', () => {
    expect(authErrorMessage('otp_expired')).toMatch(/ya fue usado o expiró/)
    expect(authErrorMessage('Email link is invalid or has expired')).toMatch(
      /ya fue usado o expiró/,
    )
    expect(authErrorMessage('PKCE code verifier not found in storage')).toMatch(
      /ya fue usado o expiró/,
    )
  })
  it('traduce límite de envíos y tiene mensaje por defecto', () => {
    expect(authErrorMessage('over_email_send_rate_limit')).toMatch(/Demasiados intentos/)
    expect(authErrorMessage('algo raro')).toMatch(/No fue posible/)
  })
})
