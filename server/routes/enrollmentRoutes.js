const express = require('express')
const Enrollment = require('../models/Enrollment')
const { auth } = require('../middleware/auth')

const router = express.Router()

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
