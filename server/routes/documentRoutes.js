const express = require('express')
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
const multer = require('multer')
const Document = require('../models/Document')
const Lesson = require('../models/Lesson')
const { auth, adminOnly } = require('../middleware/auth')

const router = express.Router()
const uploadDirectory = path.join(__dirname, '..', 'uploads')
const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    callback(null, file.mimetype === 'application/pdf')
  },
})

async function checkLesson(req, res, next) {
  const { lessonId } = req.params
  if (!mongoose.isObjectIdOrHexString(lessonId)) {
    return res.status(400).json({ message: 'Invalid lesson id' })
  }

  try {
    const lesson = await Lesson.findById(lessonId)
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' })
    }

    next()
  } catch (error) {
    console.error('Lesson lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

function handleUpload(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) {
      return next()
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'File must be 10 MB or smaller' })
    }
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ message: 'Invalid file upload' })
    }

    console.error('File upload failed:', error)
    res.status(500).json({ message: 'File upload failed' })
  })
}

router.post(
  '/lessons/:lessonId/documents',
  auth,
  adminOnly,
  checkLesson,
  handleUpload,
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: 'A PDF file is required' })
    }

    try {
      const document = await Document.create({
        lesson: req.params.lessonId,
        originalName: req.file.originalname,
        filePath: path.join('uploads', req.file.filename),
      })
      res.status(201).json(document)
    } catch (error) {
      try {
        await fs.promises.unlink(req.file.path)
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Uploaded file cleanup failed:', cleanupError)
        }
      }

      if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid document data' })
      }

      console.error('Document creation failed:', error)
      res.status(500).json({ message: 'Server error' })
    }
  },
)

router.get('/lessons/:lessonId/documents', checkLesson, async (req, res) => {
  try {
    const documents = await Document.find({ lesson: req.params.lessonId })
    res.json(documents)
  } catch (error) {
    console.error('Document lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/documents/:id/file', async (req, res) => {
  const { id } = req.params
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid document id' })
  }

  try {
    const document = await Document.findById(id)
    if (!document) {
      return res.status(404).json({ message: 'Document not found' })
    }

    const filePath = path.join(uploadDirectory, path.basename(document.filePath))
    const stream = fs.createReadStream(filePath)
    stream.on('error', (error) => {
      if (error.code === 'ENOENT' && !res.headersSent) {
        return res.status(404).json({ message: 'File not found' })
      }

      console.error('Document stream failed:', error)
      if (!res.headersSent) {
        res.status(500).json({ message: 'Unable to stream file' })
      } else {
        res.destroy(error)
      }
    })

    res.type('application/pdf')
    stream.pipe(res)
  } catch (error) {
    console.error('Document lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
