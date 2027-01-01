const jwt = require('jsonwebtoken')
const User = require('../models/User')

async function auth(req, res, next) {
  const authorization = req.headers.authorization

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' })
  }

  const token = authorization.slice(7).trim()
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' })
  }

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }

  if (typeof decoded !== 'object' || !decoded.id) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }

  try {
    const user = await User.findById(decoded.id).select('-password')
    if (!user) {
      return res.status(401).json({ message: 'User not found' })
    }

    req.user = user
    next()
  } catch (error) {
    console.error('Authentication lookup failed:', error)
    res.status(500).json({ message: 'Server error' })
  }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' })
  }

  next()
}

module.exports = { auth, adminOnly }
