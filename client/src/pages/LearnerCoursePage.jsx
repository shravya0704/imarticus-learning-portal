import React, { useEffect, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import api from '../services/api.js'

async function requestJson(url) {
  const response = await api(url)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function LearnerCoursePage() {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [completedLessonIds, setCompletedLessonIds] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isEnrolled, setIsEnrolled] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCourse() {
      setIsLoading(true)
      setIsEnrolled(false)
      setCourse(null)
      setModules([])
      setError('')

      try {
        const enrollments = await requestJson('/api/enrollments/my')
        const hasEnrollment = enrollments.some(
          (enrollment) => String(enrollment.course?._id) === id,
        )

        if (!hasEnrollment) {
          return
        }

        const [courseData, moduleData, completedIds] = await Promise.all([
          requestJson(`/api/courses/${id}`),
          requestJson(`/api/courses/${id}/modules`),
          requestJson(`/api/courses/${id}/progress`),
        ])
        const modulesWithLessons = await Promise.all(
          moduleData.map(async (module) => ({
            ...module,
            lessons: await requestJson(`/api/modules/${module._id}/lessons`),
          })),
        )

        setCourse(courseData)
        setModules(modulesWithLessons)
        setCompletedLessonIds(completedIds.map(String))
        setIsEnrolled(true)
      } catch (requestError) {
        setError(requestError.message || 'Could not load course')
      } finally {
        setIsLoading(false)
      }
    }

    loadCourse()
  }, [id])

  if (isLoading) {
    return (
      <main className="container py-4">
        <p>Loading course...</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="container py-4">
        <Link className="btn btn-outline-secondary mb-3" to="/my-courses">
          Back to My Courses
        </Link>
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </main>
    )
  }

  if (!isEnrolled || !course) {
    return (
      <main className="container py-4">
        <Link className="btn btn-outline-secondary mb-3" to="/my-courses">
          Back to My Courses
        </Link>
        <p>You are not enrolled in this course.</p>
      </main>
    )
  }

  return (
    <main className="container py-4">
      <Link className="btn btn-outline-secondary mb-3" to="/my-courses">
        Back to My Courses
      </Link>
      <h1 className="mb-4">{course.title}</h1>
      <div className="row g-4">
        <aside className="col-12 col-md-4">
          <Sidebar
            courseId={id}
            modules={modules}
            completedLessonIds={completedLessonIds}
          />
        </aside>
        <section className="col-12 col-md-8">
          <Outlet
            context={{
              modules,
              completedLessonIds,
              setCompletedLessonIds,
            }}
          />
        </section>
      </div>
    </main>
  )
}

export default LearnerCoursePage
