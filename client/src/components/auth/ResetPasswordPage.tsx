import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button, Input } from '@/components/ui'
import { resetPassword } from '@/lib/api'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const email = params.get('email') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const linkValid = !!token && !!email

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (password !== confirm) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await resetPassword({ email, token, password })
      setDone(true)
      toast.success('Password updated — you can now sign in')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'This reset link is invalid or has expired')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(60% 50% at 15% 10%, rgba(108,99,255,0.18), transparent 60%),' +
            'radial-gradient(50% 40% at 90% 90%, rgba(0,212,170,0.10), transparent 60%), #0a0b0f',
        }}
      />

      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white shadow-lg shadow-brand-500/30 mb-4 p-1.5">
            <img src="/logo.jpg" alt="ACGF logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            ACGF <span className="text-brand-400">HR</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Set a new password</p>
        </div>

        <div className="bg-surface-1/80 backdrop-blur border border-white/10 rounded-2xl p-6 shadow-2xl">
          {!linkValid ? (
            <div className="text-center space-y-3">
              <p className="text-sm text-slate-200 font-medium">Invalid reset link</p>
              <p className="text-xs text-slate-500">This password reset link is missing or malformed. Please request a new one.</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/forgot-password')} className="w-full justify-center">
                Request a New Link
              </Button>
            </div>
          ) : done ? (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/25">
                <svg className="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6 9 17l-5-5"/></svg>
              </div>
              <p className="text-sm text-slate-200 font-medium">Password updated</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/login', { state: { email } })} className="w-full justify-center">
                Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <p className="text-xs text-slate-500 -mt-1">Choose a new password for <span className="text-slate-300">{email}</span>.</p>
              <Input
                label="New Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" size="lg" loading={loading} className="mt-1 w-full justify-center">
                Update Password
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-sm text-slate-500 mt-5">
          <button onClick={() => navigate('/login')} className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
            Back to Sign In
          </button>
        </p>
      </div>
    </div>
  )
}
