'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, ApiError } from '@/lib/api'
import { toast } from 'sonner'
import { Loader2, Send } from 'lucide-react'

export function NewsletterForm({ light }: { light?: boolean }) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    try {
      const res = await api.post<{ message: string }>('/api/newsletter', { email })
      toast.success(res.message)
      setEmail('')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erreur lors de l\'inscription.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row" aria-label="Inscription à la newsletter">
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Votre adresse e-mail"
        aria-label="Adresse e-mail pour la newsletter"
        className={light ? 'border-stone-600 bg-stone-800 text-ivory placeholder:text-stone-400' : ''}
      />
      <Button type="submit" disabled={loading} className="shrink-0">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        S'inscrire
      </Button>
    </form>
  )
}
