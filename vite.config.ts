import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function localApiDevPlugin(): Plugin {
  return {
    name: 'local-tamu-api-dev',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) {
          process.env[k] = v
        }
      }

      server.middlewares.use('/api/tamu', async (req, res, next) => {
        if (req.method !== 'POST' && req.method !== 'GET') {
          return next()
        }

        try {
          const body = req.method === 'POST' ? await readJsonBody(req) : {}
          const hasSheetCreds = Boolean(
            (process.env.GOOGLE_SHEET_ID?.trim() &&
              process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
              process.env.GOOGLE_PRIVATE_KEY) ||
              (process.env.GOOGLE_SHEET_ID?.trim() &&
                process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()),
          )

          if (hasSheetCreds) {
            const mod = (await server.ssrLoadModule('/api/tamu.ts')) as {
              default: (
                req: { method: string; body: Record<string, unknown> },
                res: {
                  status: (code: number) => { json: (data: unknown) => void }
                  setHeader: (name: string, value: string) => void
                },
              ) => Promise<void>
            }

            let statusCode = 200
            const mockRes = {
              setHeader: (name: string, value: string) => {
                res.setHeader(name, value)
              },
              status: (code: number) => {
                statusCode = code
                return {
                  json: (data: unknown) => sendJson(res, statusCode, data),
                }
              },
            }

            await mod.default(
              { method: req.method ?? 'GET', body },
              mockRes,
            )
            return
          }

          if (req.method === 'GET') {
            return sendJson(res, 200, {
              ok: true,
              configured: false,
              message: 'Mode Pratinjau Lokal aktif (.env belum lengkap).',
            })
          }

          // Local preview fallback when .env Google Sheets credentials are not set yet
          const required = [
            'hari',
            'tanggal',
            'jam',
            'nama',
            'jabatan',
            'alamat',
            'instansi',
            'maksud',
            'diterimaOleh',
          ]
          for (const field of required) {
            const val = typeof body[field] === 'string' ? body[field].trim() : ''
            if (!val) {
              return sendJson(res, 400, {
                ok: false,
                message: `Kolom ${field} wajib diisi.`,
              })
            }
          }

          const now = new Date()
          const formattedDate = `${new Intl.DateTimeFormat('id-ID', {
            timeZone: 'Asia/Makassar',
            dateStyle: 'full',
            timeStyle: 'medium',
          }).format(now)} WITA`

          return sendJson(res, 200, {
            ok: true,
            mode: 'local-preview',
            timestampServer: now.toISOString(),
            formattedDate,
            message: 'Tersimpan dalam mode pratinjau lokal.',
            submitted: body,
          })
        } catch {
          return sendJson(res, 400, {
            ok: false,
            message: 'Format request JSON tidak valid.',
          })
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localApiDevPlugin()],
})
