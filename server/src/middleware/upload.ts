import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { config } from '../config.js'

fs.mkdirSync(config.uploadsDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(config.uploadsDir, { recursive: true })
    cb(null, config.uploadsDir)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 48)
    cb(null, `${Date.now()}-${base || 'file'}${ext}`)
  },
})

export const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
})
