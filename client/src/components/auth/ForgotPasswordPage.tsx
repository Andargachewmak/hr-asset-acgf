import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button, Input } from '@/components/ui'
import { requestPasswordReset } from '@/lib/api'

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await requestPasswordReset(email)
      setSent(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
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
          <p className="text-sm text-slate-500 mt-1">Reset your password</p>
        </div>

        <div className="bg-surface-1/80 backdrop-blur border border-white/10 rounded-2xl p-6 shadow-2xl">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/25">
                <svg className="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/></svg>
              </div>
              <div>
                <p className="text-sm text-slate-200 font-medium">Check your email</p>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  If an account exists for <span className="text-slate-300">{email}</span>, we've sent a password reset link. It expires in 30 minutes.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')} className="w-full justify-center">
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <p className="text-xs text-slate-500 -mt-1">Enter the email associated with your account and we'll send you a link to reset your password.</p>
              <Input
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" variant="primary" size="lg" loading={loading} className="mt-1 w-full justify-center">
                Send Reset Link
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-sm text-slate-500 mt-5">
          Remembered your password?{' '}
          <button onClick={() => navigate('/login')} className="text-brand-400 hover:text-brand-300 font-medium transition-colors">
            Sign in
          </button>
        </p>
      </div>
    </div>
  )
}
