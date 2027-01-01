const express = require('express')
const mongoose = require('mongoose')
const Course = require('../models/Course')
const Module = require('../models/Module')
const { auth, adminOnly } = require('../middleware/auth')

const router = express.Router()

function handleError(res, error) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid input' })
  }

  console.error('Course request failed:', error)
  return res.status(500).json({ message: 'Server error' })
}

router.get('/', async (req, res) => {
  try {
    const courses = await Course.find()
    res.json(courses)
  } catch (error) {
    handleError(res, error)
  }
})

router.get('/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }

  try {
    const course = await Course.findById(req.params.id)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    res.json(course)
  } catch (error) {
    handleError(res, error)
  }
})

router.post('/', auth, adminOnly, async (req, res) => {
  const { title, description, image } = req.body || {}
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    (description !== undefined && typeof description !== 'string') ||
    (image !== undefined && typeof image !== 'string')
  ) {
    return res.status(400).json({ message: 'Invalid course data' })
  }

  try {
    const course = await Course.create({ title, description, image })
    res.status(201).json(course)
  } catch (error) {
    handleError(res, error)
  }
})

router.put('/:id', auth, adminOnly, async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }

  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ message: 'Invalid course data' })
  }

  const updates = {}
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return res.status(400).json({ message: 'Invalid course title' })
    }
    updates.title = body.title
  }
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return res.status(400).json({ message: 'Invalid course description' })
    }
    updates.description = body.description
  }
  if (body.image !== undefined) {
    if (typeof body.image !== 'string') {
      return res.status(400).json({ message: 'Invalid course image' })
    }
    updates.image = body.image
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'No course fields to update' })
  }

  try {
    const course = await Course.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    res.json(course)
  } catch (error) {
    handleError(res, error)
  }
})

router.delete('/:id', auth, adminOnly, async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }

  try {
    const course = await Course.findByIdAndDelete(req.params.id)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    res.json({ message: 'Course deleted' })
  } catch (error) {
    handleError(res, error)
  }
})

router.post('/:courseId/modules', async (req, res) => {
  const { courseId } = req.params
  const { title, order } = req.body || {}

  if (!mongoose.isObjectIdOrHexString(courseId)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }
  if (typeof title !== 'string' || !title.trim() || !Number.isFinite(order)) {
    return res.status(400).json({ message: 'Invalid module data' })
  }

  try {
    const course = await Course.findById(courseId)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    const module = await Module.create({ course: courseId, title, order })
    res.status(201).json(module)
  } catch (error) {
    handleError(res, error)
  }
})

router.get('/:courseId/modules', async (req, res) => {
  const { courseId } = req.params
  if (!mongoose.isObjectIdOrHexString(courseId)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }

  try {
    const course = await Course.findById(courseId)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    const modules = await Module.find({ course: courseId }).sort({ order: 1 })
    res.json(modules)
  } catch (error) {
    handleError(res, error)
  }
})

module.exports = router
