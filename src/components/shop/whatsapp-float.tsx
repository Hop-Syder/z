'use client'

import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { api } from '@/lib/api'

/** Bouton WhatsApp flottant (masqué si le numéro n'est pas configuré par l'administrateur). */
export function WhatsAppFloat() {
  const [number, setNumber] = useState('')
  useEffect(() => {
    api.get<{ settings: { whatsappNumber: string } }>('/api/settings')
      .then((d) => setNumber(d.settings.whatsappNumber || ''))
      .catch(() => {})
  }, [])

  if (!number) return null

  return (
    <a
      href={`https://wa.me/${number.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Bonjour Alixco Luxe ! J\'ai une question sur vos créations.')}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Discuter sur WhatsApp"
      className="safe-bottom fixed bottom-[5.75rem] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-transform hover:scale-105 lg:bottom-6 lg:right-6"
    >
      <MessageCircle className="h-6 w-6" />
    </a>
  )
}
