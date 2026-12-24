import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { db } from '../db/repository.js'
import { type AuthedRequest, requireAuth, signAuthToken } from '../middleware/auth.js'

export const authRouter = Router()

authRouter.post('/login', async (req, res) => {
  const { identifier, password } = req.body as { identifier?: string; password?: string }
  if (!identifier || !password) {
    res.status(400).json({ error: 'Email or Unit Code and password are required' })
    return
  }

  const user = await db.findUserByEmailOrUnit(identifier)
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const token = signAuthToken({
    userId: user._id,
    email: user.email,
    role: user.role,
    unitCode: user.unitCode,
    name: user.name,
  })

  const unit = user.unitCode ? await db.findUnitByCode(user.unitCode) : null

  res.json({
    token,
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      unitCode: user.unitCode,
      name: user.name,
      designation: user.designation,
    },
    unit,
  })
})

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  const user = await db.findUserById(req.user!.userId)
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  const unit = user.unitCode ? await db.findUnitByCode(user.unitCode) : null
  res.json({
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      unitCode: user.unitCode,
      name: user.name,
      designation: user.designation,
    },
    unit,
  })
})
