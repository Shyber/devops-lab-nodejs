// Explicit fixture environment for automated browser/Postman checks.
process.env.CIRS_MODE = 'demo'
await import('../src/index.js')
