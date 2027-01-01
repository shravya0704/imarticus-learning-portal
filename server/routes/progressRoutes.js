const express = require('express')
const mongoose = require('mongoose')
const Course = require('../models/Course')
const Enrollment = require('../models/Enrollment')
const Lesson = require('../models/Lesson')
const Module = require('../models/Module')
const Progress = require('../models/Progress')
const { auth } = require('../middleware/auth')

const router = express.Router()

async function hasActiveEnrollment(userId, courseId) {
  return Enrollment.exists({
    user: userId,
    course: courseId,
    status: 'active',
  })
}

router.post('/lessons/:lessonId/progress', auth, async (req, res) => {
  const { lessonId } = req.params
  if (!mongoose.isObjectIdOrHexString(lessonId)) {
    return res.status(400).json({ message: 'Invalid lesson id' })
  }

  try {
    const lesson = await Lesson.findById(lessonId).populate('module', 'course')
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' })
    }
    if (!lesson.module) {
      return res.status(404).json({ message: 'Module not found' })
    }

    const courseId = lesson.module.course
    if (!(await Course.exists({ _id: courseId }))) {
      return res.status(404).json({ message: 'Course not found' })
    }
    if (!(await hasActiveEnrollment(req.user._id, courseId))) {
      return res.status(403).json({ message: 'Active enrollment required' })
    }

    const progress = await Progress.findOneAndUpdate(
      { user: req.user._id, lesson: lessonId },
      { $set: { completed: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    )
    res.json(progress)
  } catch (error) {
    console.error('Progress update failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/courses/:courseId/progress', auth, async (req, res) => {
  const { courseId } = req.params
  if (!mongoose.isObjectIdOrHexString(courseId)) {
    return res.status(400).json({ message: 'Invalid course id' })
  }

  try {
    const course = await Course.findById(courseId)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }
    if (!(await hasActiveEnrollment(req.user._id, courseId))) {
      return res.status(403).json({ message: 'Active enrollment required' })
    }

    const modules = await Module.find({ course: courseId }).select('_id')
    const lessons = await Lesson.find({
      module: { $in: modules.map((module) => module._id) },
    }).select('_id')
    const lessonIds = await Progress.find({
      user: req.user._id,
      completed: true,
      lesson: { $in: lessons.map((lesson) => lesson._id) },
    }).distinct('lesson')

    res.json(lessonIds)
  } catch (error) {
    console.error('Progress lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
