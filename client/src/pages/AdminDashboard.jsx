import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api.js'

async function requestJson(url, options) {
  const response = await api(url, options)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function AdminDashboard() {
  const [courses, setCourses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function loadCourses() {
    setError('')
    setIsLoading(true)
    try {
      setCourses(await requestJson('/api/courses'))
    } catch (requestError) {
      setError(requestError.message || 'Could not load courses')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  async function handleCreateCourse(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      await requestJson('/api/courses', {
        method: 'POST',
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          image: formData.get('image'),
        }),
      })
      form.reset()
      await loadCourses()
    } catch (requestError) {
      setError(requestError.message || 'Could not create course')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteCourse(course) {
    if (!window.confirm(`Delete "${course.title}"?`)) {
      return
    }

    setError('')
    try {
      await requestJson(`/api/courses/${course._id}`, { method: 'DELETE' })
      await loadCourses()
    } catch (requestError) {
      setError(requestError.message || 'Could not delete course')
    }
  }

  return (
    <main className="container py-4">
      <h1 className="mb-4">Admin Dashboard</h1>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <section className="card mb-4">
        <div className="card-body">
          <h2 className="h4 card-title">New Course</h2>
          <form onSubmit={handleCreateCourse}>
            <div className="mb-3">
              <label htmlFor="course-title" className="form-label">
                Title
              </label>
              <input
                id="course-title"
                name="title"
                className="form-control"
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="course-description" className="form-label">
                Description
              </label>
              <textarea
                id="course-description"
                name="description"
                className="form-control"
                rows="3"
              />
            </div>
            <div className="mb-3">
              <label htmlFor="course-image" className="form-label">
                Image URL
              </label>
              <input
                id="course-image"
                name="image"
                className="form-control"
                type="url"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Create Course'}
            </button>
          </form>
        </div>
      </section>

      <h2 className="h4 mb-3">Courses</h2>
      {isLoading ? (
        <p>Loading courses...</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Description</th>
                <th scope="col">Image URL</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course._id}>
                  <td>{course.title}</td>
                  <td>{course.description}</td>
                  <td className="text-break">{course.image}</td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        type="button"
                        onClick={() => navigate(`/admin/courses/${course._id}`)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        type="button"
                        onClick={() => handleDeleteCourse(course)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td className="text-center" colSpan="4">
                    No courses yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default AdminDashboard
