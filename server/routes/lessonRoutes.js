const express = require('express')
const mongoose = require('mongoose')
const Module = require('../models/Module')
const Lesson = require('../models/Lesson')

const router = express.Router()

function handleError(res, error) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid input' })
  }

  console.error('Lesson request failed:', error)
  return res.status(500).json({ message: 'Server error' })
}

router.post('/modules/:moduleId/lessons', async (req, res) => {
  const { moduleId } = req.params
  const { title, videoUrl, order } = req.body || {}

  if (!mongoose.isObjectIdOrHexString(moduleId)) {
    return res.status(400).json({ message: 'Invalid module id' })
  }
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    !Number.isFinite(order) ||
    (videoUrl !== undefined && typeof videoUrl !== 'string')
  ) {
    return res.status(400).json({ message: 'Invalid lesson data' })
  }

  try {
    const parentModule = await Module.findById(moduleId)
    if (!parentModule) {
      return res.status(404).json({ message: 'Module not found' })
    }

    const lesson = await Lesson.create({ module: moduleId, title, videoUrl, order })
    res.status(201).json(lesson)
  } catch (error) {
    handleError(res, error)
  }
})

router.get('/modules/:moduleId/lessons', async (req, res) => {
  const { moduleId } = req.params
  if (!mongoose.isObjectIdOrHexString(moduleId)) {
    return res.status(400).json({ message: 'Invalid module id' })
  }

  try {
    const parentModule = await Module.findById(moduleId)
    if (!parentModule) {
      return res.status(404).json({ message: 'Module not found' })
    }

    const lessons = await Lesson.find({ module: moduleId }).sort({ order: 1 })
    res.json(lessons)
  } catch (error) {
    handleError(res, error)
  }
})

router.put('/lessons/:id', async (req, res) => {
  const { id } = req.params
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'Invalid lesson id' })
  }

  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ message: 'Invalid lesson data' })
  }

  const updates = {}
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return res.status(400).json({ message: 'Invalid lesson title' })
    }
    updates.title = body.title
  }
  if (body.videoUrl !== undefined) {
    if (typeof body.videoUrl !== 'string') {
      return res.status(400).json({ message: 'Invalid lesson video URL' })
    }
    updates.videoUrl = body.videoUrl
  }
  if (body.order !== undefined) {
    if (!Number.isFinite(body.order)) {
      return res.status(400).json({ message: 'Invalid lesson order' })
    }
    updates.order = body.order
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'No lesson fields to update' })
  }

  try {
    const lesson = await Lesson.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' })
    }

    res.json(lesson)
  } catch (error) {
    handleError(res, error)
  }
})

module.exports = router
