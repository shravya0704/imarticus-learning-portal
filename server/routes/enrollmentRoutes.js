const express = require('express')
const bcrypt = require('bcrypt')
const crypto = require('crypto')
const Course = require('../models/Course')
const Enrollment = require('../models/Enrollment')
const User = require('../models/User')
const { auth } = require('../middleware/auth')

const router = express.Router()
const educationLevels = [
  'high-school',
  'undergraduate',
  'graduate',
  'postgraduate',
  'working-professional',
  'other',
]

router.post('/apply', async (req, res) => {
  const body = req.body || {}
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const educationLevel = body.educationLevel
  const courseTitle = typeof body.courseTitle === 'string' ? body.courseTitle.trim() : ''
  const phoneDigits = phone.replace(/\D/g, '')

  if (
    !name ||
    name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    !/^\+?[0-9().\s-]+$/.test(phone) ||
    phone.length > 20 ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15 ||
    !educationLevels.includes(educationLevel) ||
    !courseTitle
  ) {
    return res.status(400).json({ message: 'Please provide valid application details' })
  }

  try {
    const course = await Course.findOne({ title: courseTitle })
    if (!course) {
      return res.status(404).json({ message: 'This program is not available for applications' })
    }

    let user = await User.findOne({ email })
    if (!user) {
      const temporaryPassword = crypto.randomBytes(32).toString('hex')
      const password = await bcrypt.hash(temporaryPassword, 10)
      user = await User.create({ name, email, password })
    }

    const existingEnrollment = await Enrollment.findOne({
      user: user._id,
      course: course._id,
    })
    if (existingEnrollment) {
      return res.status(409).json({ message: 'An application already exists for this program' })
    }

    await Enrollment.create({
      user: user._id,
      course: course._id,
      applicantName: name,
      phone,
      educationLevel,
      status: 'applied',
    })

    res.status(201).json({ message: 'Your application has been received.' })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An application already exists for this program' })
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Please provide valid application details' })
    }

    console.error('Application submission failed:', error)
    res.status(500).json({ message: 'Could not submit application' })
  }
})

router.get('/my', auth, async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      user: req.user._id,
      status: 'active',
    }).populate('course')

    res.json(enrollments)
  } catch (error) {
    console.error('Enrollment lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
