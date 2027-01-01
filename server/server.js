require('dotenv').config()

const cors = require('cors')
const express = require('express')
const connectDB = require('./config/db')
const authRoutes = require('./routes/authRoutes')
const courseRoutes = require('./routes/courseRoutes')
const lessonRoutes = require('./routes/lessonRoutes')
const documentRoutes = require('./routes/documentRoutes')
const enrollmentRoutes = require('./routes/enrollmentRoutes')
const progressRoutes = require('./routes/progressRoutes')
const aiRoutes = require('./routes/aiRoutes')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api', lessonRoutes)
app.use('/api', documentRoutes)
app.use('/api/enrollments', enrollmentRoutes)
app.use('/api', progressRoutes)
app.use('/api', aiRoutes)

app.get('/', (req, res) => {
  res.send('API running')
})

async function startServer() {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

startServer()
