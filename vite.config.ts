import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import aws4 from 'aws4'
import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  if (mode === 'pages') {
    const base = '/web_frontend_percentage/'

    return {
      base,
      plugins: [
        react(),
        VitePWA({
          strategies: 'injectManifest',
          srcDir: 'src',
          filename: 'sw.js',
          injectRegister: false,
          registerType: 'autoUpdate',
          manifest: {
            name: 'Проценты по вкладам',
            short_name: 'Вклады',
            start_url: base,
            scope: base,
            display: 'standalone',
            background_color: '#121214',
            theme_color: '#121214',
            icons: [192, 512].map(size => ({
              src: `icon-${size}.png`,
              sizes: `${size}x${size}`,
              type: 'image/png',
            })),
          },
          injectManifest: {
            globPatterns: ['**/*.{html,js,css,png,jpg,mp4}'],
            maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          },
        }),
        {
          name: 'pages-spa-fallback',
          apply: 'build',
          closeBundle() {
            copyFileSync('dist/index.html', 'dist/404.html')
          },
        },
      ],
    }
  }

  const isLan = mode === 'lan'
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const backendEnv = loadEnv(
      mode,
      resolve(env.GO_BACKEND_DIR || '../web_backend_percentage'),
      'MINIO_',
  )
  const minioTarget = new URL(env.MINIO_URL || 'http://localhost:9000')
  const bucket = env.MINIO_BUCKET_NAME || backendEnv.MINIO_BUCKET_NAME
  const accessKeyId = env.MINIO_ACCESS_KEY || backendEnv.MINIO_ACCESS_KEY
  const secretAccessKey = env.MINIO_SECRET_KEY || backendEnv.MINIO_SECRET_KEY

  const generatedMedia = (path: string) => {
    const pathname = new URL(path, minioTarget).pathname
    return pathname.startsWith(`/${bucket}/`)
        && /^deposit_month_\d+_(image|video)\.(jpg|png|gif|webp|mp4|webm|mov)$/.test(
            pathname.slice(`/${bucket}/`.length),
        )
  }

  return {
    plugins: [
      react(),
      ...(isLan ? [basicSsl()] : []),
      {
        name: 'read-only-s3-proxy',
        configureServer(server) {
          server.middlewares.use((request, response, next) => {
            if (request.url?.startsWith('/s3/') && !['GET', 'HEAD'].includes(request.method || '')) {
              response.writeHead(405, { Allow: 'GET, HEAD' })
              response.end()
              return
            }
            next()
          })
        },
      },
    ],
    server: {
      host: isLan ? '0.0.0.0' : undefined,
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.GO_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/s3': {
          target: minioTarget.origin,
          changeOrigin: true,
          rewrite: path => path.replace(/^\/s3/, ''),
          configure(proxy) {
            proxy.on('proxyReq', request => {
              if (
                  !accessKeyId
                  || !secretAccessKey
                  || !generatedMedia(request.path)
                  || !['GET', 'HEAD'].includes(request.method)
              ) return

              const signed = aws4.sign(
                  {
                    host: minioTarget.host,
                    path: request.path,
                    method: request.method,
                    service: 's3',
                    region: 'us-east-1',
                  },
                  { accessKeyId, secretAccessKey },
              )

              for (const [name, value] of Object.entries(signed.headers || {})) {
                if (value !== undefined) request.setHeader(name, value)
              }
            })
          },
        },
      },
    },
  }
})