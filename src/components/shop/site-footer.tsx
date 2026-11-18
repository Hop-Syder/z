'use client'

import { useEffect, useState } from 'react'
import { Link as HashLink } from '@/lib/router'
import { api } from '@/lib/api'
import { Gem, Facebook, Instagram, MapPin, Mail, Phone, Info } from 'lucide-react'
import type { SettingsDTO } from '@/lib/types'

export function SiteFooter() {
  const [settings, setSettings] = useState<SettingsDTO | null>(null)
  useEffect(() => {
    api.get<{ settings: SettingsDTO }>('/api/settings').then((d) => setSettings(d.settings)).catch(() => {})
  }, [])

  const year = new Date().getFullYear()
  const waNumber = settings?.whatsappNumber ? settings.whatsappNumber.replace(/[^0-9]/g, '') : ''

  return (
    <footer className="mt-auto border-t bg-noir text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/10">
              <Gem className="h-5 w-5 text-amber-400" />
            </span>
            <span className="font-display text-lg font-bold text-ivory">
              Alixco <span className="text-orange-400">Luxe</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-stone-400">
            Créations artisanales, bijoux gravés, tableaux personnalisés et objets d&apos;art.
            Votre imagination, notre savoir-faire.
          </p>
          <div className="mt-4 flex gap-3">
            {settings?.facebookUrl && (
              <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook Alixco Luxe"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-700 transition-colors hover:border-orange-400 hover:text-orange-400">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {settings?.instagramUrl && (
              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram Alixco Luxe"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-700 transition-colors hover:border-orange-400 hover:text-orange-400">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {waNumber && (
              <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-700 transition-colors hover:border-emerald-400 hover:text-emerald-400">
                <Phone className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <nav aria-label="Pied de page — boutique">
          <p className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-ivory">Boutique</p>
          <ul className="space-y-2 text-sm">
            <li><HashLink to="/catalogue" className="hover:text-orange-400">Tout le catalogue</HashLink></li>
            <li><HashLink to="/catalogue?custom=1" className="hover:text-orange-400">Produits personnalisables</HashLink></li>
            <li><HashLink to="/sur-mesure" className="hover:text-orange-400">Créons ensemble votre idée</HashLink></li>
            <li><HashLink to="/suivi" className="hover:text-orange-400">Suivre ma commande</HashLink></li>
            <li><HashLink to="/compte" className="hover:text-orange-400">Mon compte</HashLink></li>
          </ul>
        </nav>

        <nav aria-label="Pied de page — informations">
          <p className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-ivory">Informations</p>
          <ul className="space-y-2 text-sm">
            <li><HashLink to="/info/a-propos" className="hover:text-orange-400">À propos</HashLink></li>
            <li><HashLink to="/info/personnalisation" className="hover:text-orange-400">La personnalisation</HashLink></li>
            <li><HashLink to="/info/livraison" className="hover:text-orange-400">Politique de livraison</HashLink></li>
            <li><HashLink to="/info/retours" className="hover:text-orange-400">Retours et remboursements</HashLink></li>
            <li><HashLink to="/info/entretien" className="hover:text-orange-400">Entretien des créations</HashLink></li>
            <li><HashLink to="/info/faq" className="hover:text-orange-400">FAQ</HashLink></li>
          </ul>
        </nav>

        <div>
          <p className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-ivory">Contact</p>
          <ul className="space-y-2 text-sm">
            {settings?.shopAddress && (
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />{settings.shopAddress}</li>
            )}
            {settings?.contactEmail && (
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0 text-orange-400" />
                <a href={`mailto:${settings.contactEmail}`} className="hover:text-orange-400">{settings.contactEmail}</a>
              </li>
            )}
            {settings?.contactPhone && (
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-orange-400" />{settings.contactPhone}</li>
            )}
            <li><HashLink to="/info/contact" className="hover:text-orange-400">Page contact</HashLink></li>
            <li><HashLink to="/info/cgv" className="hover:text-orange-400">Conditions générales de vente</HashLink></li>
            <li><HashLink to="/info/confidentialite" className="hover:text-orange-400">Politique de confidentialité</HashLink></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Alixco Luxe — Tous droits réservés. Fait main à Cotonou, Bénin.</p>
          <p className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              Données de démonstration : les produits et visuels affichés sont à remplacer depuis l&apos;espace administrateur.
            </span>
          </p>
        </div>
      </div>
    </footer>
  )
}
