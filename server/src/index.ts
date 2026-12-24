import { createApp } from './app.js'
import { config } from './config.js'
import { initDatabase } from './db/repository.js'
import { runSeed } from './seed.js'

async function start() {
  if (!config.demoMasterPassword || !config.demoUnitPassword) {
    throw new Error('Set DEMO_MASTER_PASSWORD and DEMO_UNIT_PASSWORD in server/.env before starting')
  }

  const dbMode = await initDatabase()
  const seedInfo = await runSeed(false)
  console.log(
    `[DB] Mode: ${dbMode} · Units loaded: ${seedInfo.units} · Accounts: ${seedInfo.users}`,
  )

  const app = createApp()
  app.listen(config.port, () => {
    console.log(`[SERVER] Anna University NSS API listening on http://localhost:${config.port}`)
  })
}

start().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err)
  process.exit(1)
})
