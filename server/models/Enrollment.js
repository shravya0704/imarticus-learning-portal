const mongoose = require('mongoose')

const enrollmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    applicantName: String,
    phone: String,
    educationLevel: {
      type: String,
      enum: [
        'high-school',
        'undergraduate',
        'graduate',
        'postgraduate',
        'working-professional',
        'other',
      ],
    },
    status: {
      type: String,
      enum: ['applied', 'active'],
      default: 'applied',
    },
  },
  { timestamps: true },
)

module.exports = mongoose.model('Enrollment', enrollmentSchema)
