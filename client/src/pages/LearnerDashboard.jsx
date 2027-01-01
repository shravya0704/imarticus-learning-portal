import React, { useEffect, useState } from 'react'
import CourseCard from '../components/CourseCard.jsx'
import api from '../services/api.js'

async function requestJson(url) {
  const response = await api(url)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function LearnerDashboard() {
  const [courses, setCourses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCourses() {
      try {
        const enrollments = await requestJson('/api/enrollments/my')
        setCourses(enrollments.map((enrollment) => enrollment.course).filter(Boolean))
      } catch (requestError) {
        setError(requestError.message || 'Could not load your courses')
      } finally {
        setIsLoading(false)
      }
    }

    loadCourses()
  }, [])

  return (
    <main className="container py-4">
      <h1 className="mb-4">My Courses</h1>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {isLoading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <p>You are not enrolled in any active courses yet.</p>
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
          {courses.map((course) => (
            <CourseCard key={course._id} course={course} />
          ))}
        </div>
      )}
    </main>
  )
}

export default LearnerDashboard
