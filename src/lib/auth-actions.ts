import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAdmin, getCustomer, ADMIN_COOKIE, CUSTOMER_COOKIE } from '@/lib/session-server'
import { generateToken, verifyPassword, checkRateLimit, resetRateLimit } from '@/lib/auth'
import { logAudit } from '@/lib/admin-audit'

/* Sessions : 30 jours, cookie httpOnly. */
const SESSION_DAYS = 30

function sessionExpiry() {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
}

function setSessionCookie(response: NextResponse, cookieName: string, token: string) {
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

/* ---------------- Inscription ---------------- */
export async function registerCustomer(body: {
  name?: string; email?: string; password?: string; phone?: string
}) {
  const email = (body.email || '').trim().toLowerCase()
  const name = (body.name || '').trim()
  const password = body.password || ''
  const phone = (body.phone || '').trim()

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: 'Veuillez saisir une adresse e-mail valide.' }, { status: 400 })
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, { status: 400 })
  }
  if (!name) {
    return NextResponse.json({ error: 'Veuillez indiquer votre nom.' }, { status: 400 })
  }

  const existing = await db.customer.findUnique({ where: { email } })
  if (existing) {
    return NextResponse.json({ error: 'Un compte existe déjà avec cet e-mail. Connectez-vous.' }, { status: 409 })
  }

  const { hashPassword } = await import('@/lib/auth')
  const customer = await db.customer.create({
    data: { email, name, phone, passwordHash: hashPassword(password) },
  })

  const token = generateToken()
  await db.session.create({
    data: { id: token, role: 'customer', customerId: customer.id, expiresAt: sessionExpiry() },
  })
  const res = NextResponse.json({
    account: { id: customer.id, email: customer.email, name: customer.name, phone: customer.phone },
  })
  setSessionCookie(res, CUSTOMER_COOKIE, token)
  return res
}

/* ---------------- Connexion client ---------------- */
export async function loginCustomer(body: { email?: string; password?: string }, ip: string) {
  const email = (body.email || '').trim().toLowerCase()
  const password = body.password || ''
  const key = `login:${ip}:${email}`

  if (!checkRateLimit(key)) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.' },
      { status: 429 }
    )
  }
  const customer = await db.customer.findUnique({ where: { email } })
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    return NextResponse.json({ error: 'E-mail ou mot de passe incorrect.' }, { status: 401 })
  }
  resetRateLimit(key)
  const token = generateToken()
  await db.session.create({
    data: { id: token, role: 'customer', customerId: customer.id, expiresAt: sessionExpiry() },
  })
  const res = NextResponse.json({
    account: { id: customer.id, email: customer.email, name: customer.name, phone: customer.phone },
  })
  setSessionCookie(res, CUSTOMER_COOKIE, token)
  return res
}

/* ---------------- Déconnexion ---------------- */
export async function logout(kind: 'customer' | 'admin') {
  const store = await cookies()
  const cookieName = kind === 'admin' ? ADMIN_COOKIE : CUSTOMER_COOKIE
  const token = store.get(cookieName)?.value
  if (token) {
    await db.session.deleteMany({ where: { id: token } })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(cookieName, '', { httpOnly: true, path: '/', maxAge: 0 })
  return res
}

/* ---------------- Connexion admin ---------------- */
export async function loginAdmin(body: { username?: string; password?: string }, ip: string) {
  const username = (body.username || '').trim().toLowerCase()
  const password = body.password || ''
  const key = `admin:${ip}:${username}`

  if (!checkRateLimit(key)) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.' },
      { status: 429 }
    )
  }
  const admin = await db.adminUser.findUnique({ where: { username } })
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return NextResponse.json({ error: 'Identifiants administrateur incorrects.' }, { status: 401 })
  }
  resetRateLimit(key)
  const token = generateToken()
  await db.session.create({
    data: { id: token, role: 'admin', adminUserId: admin.id, expiresAt: sessionExpiry() },
  })
  await logAudit(admin.username, 'login', 'auth')
  const res = NextResponse.json({ ok: true })
  setSessionCookie(res, ADMIN_COOKIE, token)
  return res
}

export { getCustomer, getAdmin }
