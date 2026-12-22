import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const server = await preview({
  root,
  preview: { host: '127.0.0.1', port: 5180, strictPort: false, open: false }
})
const address = server.resolvedUrls.local[0]
console.log('CITYON — Open World Nashik')
console.log('Local preview at', address)
console.log('Keep this window open while exploring. Press Ctrl+C to stop.')

const installations = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean)
const chrome = installations.map(dir => join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe')).find(existsSync)
const edge = installations.map(dir => join(dir, 'Microsoft', 'Edge', 'Application', 'msedge.exe')).find(existsSync)
const browser = chrome || edge
if (process.argv.includes('--check')) {
  const response = await fetch(address)
  if (!response.ok || !(await response.text()).includes('Open World Nashik')) throw Error('Preview failed')
  console.log('Preview verified. Browser:', browser || 'manual')
  await server.close()
} else if (browser && process.env.LOCALAPPDATA) {
  const profile = join(process.env.LOCALAPPDATA, 'CITYON-Open-World', chrome ? 'Chrome' : 'Edge')
  const child = spawn(browser, [
    '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
    '--force-high-performance-gpu', '--use-angle=d3d11', '--app=' + address
  ], { detached: true, stdio: 'ignore' })
  child.on('error', () => console.log('Please open the local preview address above.'))
  child.unref()
} else {
  console.log('Please open the local preview address in a WebGL2 browser.')
}
