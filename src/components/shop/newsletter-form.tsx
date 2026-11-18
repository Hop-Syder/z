'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, ApiError } from '@/lib/api'
import { useI18n } from '@/lib/i18n'
import { toast } from 'sonner'
import { Loader2, Send } from 'lucide-react'

export function NewsletterForm({ light }: { light?: boolean }) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const { t } = useI18n()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    try {
      const res = await api.post<{ message: string }>('/api/newsletter', { email })
      toast.success(res.message)
      setEmail('')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('news.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row" aria-label={t('news.form.aria')}>
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t('news.placeholder')}
        aria-label={t('news.email.aria')}
        className={light ? 'border-stone-600 bg-stone-800 text-ivory placeholder:text-stone-400' : ''}
      />
      <Button type="submit" disabled={loading} className="shrink-0">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {t('news.submit')}
      </Button>
    </form>
  )
}
