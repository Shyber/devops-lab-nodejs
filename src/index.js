import 'dotenv/config'
import app from './app.js'
import { connectDatabase, disconnectDatabase, connection } from './data/db.js'
import { initialiseData } from './data/seed.js'

const port = Number(process.env.PORT || 3000)
try {
  await connectDatabase()
  console.log(`Connected to MongoDB: ${connection.name}`)
  await initialiseData()
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`[CIRS] http://127.0.0.1:${port} - MongoDB connected`)
  })
  server.on('error', async error => {
    console.error(`[CIRS] Server failed: ${error.code}`)
    await disconnectDatabase()
    process.exitCode = 1
  })
  const shutdown = () => server.close(async () => { await disconnectDatabase() })
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch (error) {
  // Connection errors can contain credentials. Do not print their message or URI.
  console.error(`[CIRS] Startup failed (${error.code || error.name}). Check MONGO_URI, network access and replica-set availability.`)
  await disconnectDatabase()
  process.exitCode = 1
}
