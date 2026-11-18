/* Types partagés Alixco Luxe — utilisés côté client et serveur. */

export type OptionChoice = {
  value: string
  label: string
  priceDelta?: number
}

export type OptionGroup = {
  id: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'color' | 'symbol' | 'upload' | 'date' | 'number'
  required?: boolean
  placeholder?: string
  help?: string
  maxLength?: number
  priceDelta?: number
  perCharPrice?: number
  choices?: OptionChoice[]
  showPreview?: boolean
  previewDefaults?: { color?: string; fontFamily?: string }
}

export type VariantGroup = {
  id: string
  label: string
  required?: boolean
  choices: OptionChoice[]
}

export type ProductColor = { value: string; label: string }

export type Product = {
  id: string
  name: string
  slug: string
  shortDescription: string
  description: string
  basePrice: number
  images: string[]
  materials: string
  dimensions: string
  colors: ProductColor[]
  variants: VariantGroup[]
  stock: number
  availability: 'in_stock' | 'made_to_order' | 'custom_only'
  customizable: boolean
  optionsConfig: OptionGroup[]
  fabricationDays: number
  careInstructions: string
  featured: boolean
  isNew: boolean
  bestSeller: boolean
  demo: boolean
  active: boolean
  salesCount: number
  categoryId: string | null
  categoryName?: string
  categorySlug?: string
  createdAt?: string
  rating?: number
  reviewCount?: number
}

export type Category = {
  id: string
  name: string
  slug: string
  description: string
  image: string
  order: number
  active: boolean
  productCount?: number
}

export type CartItem = {
  key: string
  productId: string
  slug: string
  name: string
  image: string
  basePrice: number
  availability: string
  fabricationDays: number
  color?: string
  variantSelections: Record<string, string>
  optionAnswers: Record<string, string>
  variantLabels?: Record<string, string>
  optionLabels?: Record<string, string>
  variantDisplay?: Record<string, string>
  optionDisplay?: Record<string, string>
  customizationUnitPrice: number
  quantity: number
  note?: string
}

export type ShippingOption = {
  id: string
  country: string
  city: string
  zone?: string
  mode: string
  carrier: string
  price: number
  daysMin: number
  daysMax: number
}

export type QuoteItem = {
  productId: string
  quantity: number
  variantSelections: Record<string, string>
  optionAnswers: Record<string, string>
  color?: string
}

export type QuoteResponse = {
  items: {
    key: string
    productId: string
    name: string
    slug: string
    image: string
    basePrice: number
    unitVariantPrice: number
    unitCustomizationPrice: number
    unitPrice: number
    lineTotal: number
    quantity: number
    errors: string[]
  }[]
  subtotal: number
  customizationTotal: number
  promo?: { code: string; type: string; value: number; discount: number } | null
  promoError?: string
  discount: number
  shippingOptions: ShippingOption[]
  shippingNotAvailable: boolean
  shippingMessage?: string
  freeShippingApplied?: boolean
  fabricationDaysMax: number
  totals: { subtotal: number; discount: number; shipping: number; total: number }
}

export type OrderStatus =
  | 'recue' | 'paiement_attente' | 'paiement_confirme'
  | 'personnalisation_a_valider' | 'attente_validation_client'
  | 'preparation' | 'fabrication' | 'controle_qualite'
  | 'prete_expedition' | 'expediee' | 'en_livraison'
  | 'livree' | 'annulee'

export type OrderEventDTO = {
  id: string
  status: string
  message: string
  actor: string
  createdAt: string
}

export type OrderItemDTO = {
  id: string
  productId: string | null
  name: string
  image: string
  unitBasePrice: number
  unitVariantPrice: number
  unitCustomizationPrice: number
  variantSelections: Record<string, string>
  optionAnswers: Record<string, string>
  variantLabels?: Record<string, string>
  optionLabels?: Record<string, string>
  quantity: number
  lineTotal: number
}

export type OrderDTO = {
  id: string
  number: string
  customerName: string
  customerPhone: string
  customerEmail: string
  country: string
  city: string
  commune: string
  quarter: string
  street: string
  deliveryInstructions: string
  deliveryMode: string
  shippingLabel: string
  shippingPrice: number
  shippingDaysMin: number
  shippingDaysMax: number
  subtotal: number
  customizationTotal: number
  discount: number
  promoCode: string
  total: number
  fabricationDays: number
  paymentMethod: string
  paymentStatus: string
  status: OrderStatus
  trackingNumber: string
  internalNotes?: string
  createdAt: string
  items: OrderItemDTO[]
  events: OrderEventDTO[]
}

export type TestimonialDTO = {
  id: string
  name: string
  city: string
  rating: number
  text: string
  product: string
}

export type ReviewDTO = {
  id: string
  name: string
  rating: number
  text: string
  createdAt: string
  approved?: boolean
  productName?: string
}

export type CustomRequestDTO = {
  id: string
  name: string
  phone: string
  email: string
  type: string
  description: string
  budget: string
  dimensions: string
  desiredDate: string
  inspiration: string
  attachments: string[]
  status: string
  quoteMessage: string
  quotePrice: number
  quoteDays: number
  createdAt: string
}

export type AccountDTO = {
  id: string
  email: string
  name: string
  phone: string
  addresses: {
    id: string
    label: string
    country: string
    city: string
    commune: string
    quarter: string
    street: string
    instructions: string
  }[]
}

export type SettingsDTO = {
  facebookUrl: string
  instagramUrl: string
  whatsappNumber: string
  contactEmail: string
  contactPhone: string
  shopAddress: string
  announcement: string
  mobileMoneyInfo: string
  bankTransferInfo: string
  codEnabled: boolean
  cardsEnabled: boolean
  freeShippingThreshold: number
  freeShippingCountry: string
  demoData: boolean
}
