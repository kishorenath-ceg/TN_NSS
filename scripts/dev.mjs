import { spawn } from 'node:child_process'

const isWin = process.platform === 'win32'
const nodeCmd = process.execPath

const server = spawn(nodeCmd, ['--import', 'tsx', 'src/index.ts'], {
  cwd: new URL('../server', import.meta.url),
  stdio: 'inherit',
})

const client = spawn(nodeCmd, ['node_modules/vite/bin/vite.js', '--host'], {
  cwd: new URL('../client', import.meta.url),
  stdio: 'inherit',
})

function shutdown() {
  if (isWin) {
    server.kill()
    client.kill()
  } else {
    server.kill('SIGINT')
    client.kill('SIGINT')
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
