import fs from 'node:fs'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const distAssets = path.resolve(__dirname, './assets')
const srcAssets = path.resolve(__dirname, '../src/assets')

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  useLocalStore:
    process.env.USE_LOCAL_STORE === 'true' ||
    !(process.env.MONGODB_URI || '').trim(),
  jwtSecret:
    process.env.JWT_SECRET || 'anna-univ-nss-tn-dev-secret-change-in-prod',
  demoMasterEmail:
    process.env.DEMO_MASTER_EMAIL || 'coordinator@nss-annauniv.edu.in',
  demoMasterPassword: process.env.DEMO_MASTER_PASSWORD || '',
  demoUnitPassword: process.env.DEMO_UNIT_PASSWORD || '',
  uploadsDir: path.resolve(__dirname, '../uploads'),
  dataDir: path.resolve(__dirname, '../data'),
  assetsDir: fs.existsSync(distAssets) ? distAssets : srcAssets,
}
