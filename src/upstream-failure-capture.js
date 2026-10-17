import { AsyncLocalStorage } from 'node:async_hooks'

// DSH/pi-ai currently converts CodexApiError into PI_AI_ERROR plus display text.
// Keep the structured terminal frame beside one scheduler attempt so the
// scheduler can classify it without relying on that lossy display string.
const attemptScope = new AsyncLocalStorage()

export const withUpstreamFailureCapture = (capture, operation) => attemptScope.run(capture, operation)
export const currentUpstreamFailureCapture = () => attemptScope.getStore()

export function captureUpstreamFailureFrame(frame, target = currentUpstreamFailureCapture()) {
  if (!target || !['error', 'response.failed'].includes(frame?.type)) return
  const source = frame.type === 'response.failed'
    ? frame.response?.error
    : frame.error && typeof frame.error === 'object' ? frame.error : frame
  if (!source || typeof source !== 'object') return
  const code = typeof source.code === 'string' ? source.code : typeof frame.code === 'string' ? frame.code : undefined
  const message = typeof source.message === 'string' ? source.message : typeof frame.message === 'string' ? frame.message : undefined
  const status = Number(source.status ?? frame.status)
  if (!code && !message && !Number.isInteger(status)) return
  target.failure = {
    ...(code ? { code } : {}),
    ...(message ? { message } : {}),
    ...(Number.isInteger(status) ? { status } : {}),
  }
}
