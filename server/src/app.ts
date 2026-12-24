import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import morgan from 'morgan'
import { config } from './config.js'
import { isMongoConnected } from './db/repository.js'
import { authRouter } from './routes/auth.js'
import { masterRouter } from './routes/master.js'
import { publicRouter } from './routes/public.js'
import { unitsRouter } from './routes/units.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function createApp() {
  const app = express()

  app.use(cors({ origin: true, credentials: true }))
  app.use(express.json({ limit: '10mb' }))
  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'))
  }

  fs.mkdirSync(config.uploadsDir, { recursive: true })
  app.use('/uploads', express.static(config.uploadsDir))

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      dbMode: isMongoConnected() ? 'mongodb' : 'local-json',
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/public', publicRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/units', unitsRouter)
  app.use('/api/master', masterRouter)

  // Serve built client when deployed to college server
  const clientDist = path.resolve(__dirname, '../../client/dist')
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist))
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next()
        return
      }
      res.sendFile(path.join(clientDist, 'index.html'))
    })
  }

  return app
}
