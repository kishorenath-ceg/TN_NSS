import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import type { UserRole } from '../models/schemas.js'

export interface AuthPayload {
  userId: string
  email: string
  role: UserRole
  unitCode?: string
  name: string
}

export interface AuthedRequest extends Request {
  user?: AuthPayload
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' })
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || ''
  const queryToken = typeof req.query.token === 'string' ? req.query.token : ''
  const rawToken = header.startsWith('Bearer ') ? header.slice(7) : queryToken

  if (!rawToken) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }

  try {
    const decoded = jwt.verify(rawToken, config.jwtSecret) as AuthPayload
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' })
  }
}

export function requireMaster(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  if (req.user.role !== 'master') {
    res.status(403).json({ error: 'Master NSS Coordinator access required' })
    return
  }
  next()
}

export function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '')
}

export function requireUnitAccess(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  const targetUnit = paramStr(req.params.unitCode) || String(req.body?.unitCode ?? '')
  if (req.user.role === 'master') {
    next()
    return
  }
  if (req.user.role === 'unit' && targetUnit && req.user.unitCode === targetUnit) {
    next()
    return
  }
  res.status(403).json({ error: 'You do not have access to this NSS unit' })
}
