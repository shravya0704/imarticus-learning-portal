import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'

async function requestJson(url, options) {
  const response = await api(url, options)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function AdminCourseEditor() {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [moduleTitle, setModuleTitle] = useState('')
  const [openModules, setOpenModules] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [uploadingLessonId, setUploadingLessonId] = useState(null)
  const [error, setError] = useState('')

  async function loadCourseData() {
    setError('')
    setIsLoading(true)
    try {
      const [courseData, moduleData] = await Promise.all([
        requestJson(`/api/courses/${id}`),
        requestJson(`/api/courses/${id}/modules`),
      ])
      const modulesWithLessons = await Promise.all(
        moduleData.map(async (module) => {
          const lessons = await requestJson(`/api/modules/${module._id}/lessons`)
          const lessonsWithDocuments = await Promise.all(
            lessons.map(async (lesson) => ({
              ...lesson,
              documents: await requestJson(`/api/lessons/${lesson._id}/documents`),
            })),
          )

          return { ...module, lessons: lessonsWithDocuments }
        }),
      )

      setCourse(courseData)
      setModules(modulesWithLessons)
    } catch (requestError) {
      setError(requestError.message || 'Could not load course')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadCourseData()
  }, [id])

  async function handleUpdateCourse(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const formData = new FormData(event.currentTarget)
    try {
      const updatedCourse = await requestJson(`/api/courses/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          image: formData.get('image'),
        }),
      })
      setCourse(updatedCourse)
    } catch (requestError) {
      setError(requestError.message || 'Could not update course')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleAddModule(event) {
    event.preventDefault()
    setError('')

    try {
      await requestJson(`/api/courses/${id}/modules`, {
        method: 'POST',
        body: JSON.stringify({
          title: moduleTitle,
          order: modules.length + 1,
        }),
      })
      setModuleTitle('')
      await loadCourseData()
    } catch (requestError) {
      setError(requestError.message || 'Could not add module')
    }
  }

  async function handleAddLesson(event, module) {
    event.preventDefault()
    setError('')

    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      await requestJson(`/api/modules/${module._id}/lessons`, {
        method: 'POST',
        body: JSON.stringify({
          title: formData.get('title'),
          videoUrl: formData.get('videoUrl'),
          order: module.lessons.length + 1,
        }),
      })
      form.reset()
      await loadCourseData()
    } catch (requestError) {
      setError(requestError.message || 'Could not add lesson')
    }
  }

  async function handleUploadDocument(event, lesson) {
    event.preventDefault()
    setError('')
    setUploadingLessonId(lesson._id)

    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      const document = await requestJson(`/api/lessons/${lesson._id}/documents`, {
        method: 'POST',
        body: formData,
      })
      form.reset()
      setModules((currentModules) =>
        currentModules.map((module) => ({
          ...module,
          lessons: module.lessons.map((currentLesson) =>
            currentLesson._id === lesson._id
              ? { ...currentLesson, documents: [...currentLesson.documents, document] }
              : currentLesson,
          ),
        })),
      )
    } catch (requestError) {
      setError(requestError.message || 'Could not upload document')
    } finally {
      setUploadingLessonId(null)
    }
  }

  function toggleModule(moduleId) {
    setOpenModules((current) => ({
      ...current,
      [moduleId]: !current[moduleId],
    }))
  }

  if (isLoading) {
    return (
      <main className="container py-4">
        <p>Loading course...</p>
      </main>
    )
  }

  if (!course) {
    return (
      <main className="container py-4">
        <Link className="btn btn-outline-secondary mb-3" to="/admin">
          Back to Courses
        </Link>
        <div className="alert alert-danger" role="alert">
          {error || 'Course not found'}
        </div>
      </main>
    )
  }

  return (
    <main className="container py-4">
      <Link className="btn btn-outline-secondary mb-3" to="/admin">
        Back to Courses
      </Link>
      <h1 className="mb-4">Edit Course</h1>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <section className="card mb-4">
        <div className="card-body">
          <form onSubmit={handleUpdateCourse}>
            <div className="mb-3">
              <label htmlFor="edit-course-title" className="form-label">
                Title
              </label>
              <input
                id="edit-course-title"
                name="title"
                className="form-control"
                defaultValue={course.title}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="edit-course-description" className="form-label">
                Description
              </label>
              <textarea
                id="edit-course-description"
                name="description"
                className="form-control"
                rows="3"
                defaultValue={course.description}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="edit-course-image" className="form-label">
                Image URL
              </label>
              <input
                id="edit-course-image"
                name="image"
                className="form-control"
                type="url"
                defaultValue={course.image}
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Course'}
            </button>
          </form>
        </div>
      </section>

      <section className="mb-4">
        <h2 className="h4">Modules</h2>
        <form
          className="row g-2 mb-3"
          onSubmit={(event) => {
            handleAddModule(event)
          }}
        >
          <div className="col-sm-8">
            <label htmlFor="module-title" className="visually-hidden">
              Module title
            </label>
            <input
              id="module-title"
              className="form-control"
              value={moduleTitle}
              onChange={(event) => setModuleTitle(event.target.value)}
              placeholder="Module title"
              required
            />
          </div>
          <div className="col-sm-4">
            <button className="btn btn-success w-100" type="submit">
              Add Module
            </button>
          </div>
        </form>

        <div className="accordion">
          {modules.map((module) => {
            const isOpen = Boolean(openModules[module._id])
            return (
              <div className="accordion-item" key={module._id}>
                <h3 className="accordion-header">
                  <button
                    className={`accordion-button ${isOpen ? '' : 'collapsed'}`}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleModule(module._id)}
                  >
                    {module.title}
                  </button>
                </h3>
                <div className={`accordion-collapse collapse ${isOpen ? 'show' : ''}`}>
                  <div className="accordion-body">
                    <h4 className="h6">Lessons</h4>
                    {module.lessons.length > 0 ? (
                      <ul className="list-group mb-3">
                        {module.lessons.map((lesson) => (
                          <li className="list-group-item" key={lesson._id}>
                            <div className="fw-semibold">{lesson.title}</div>
                            {lesson.videoUrl && (
                              <span className="d-block small text-muted text-break mb-2">
                                {lesson.videoUrl}
                              </span>
                            )}
                            {lesson.documents.length > 0 && (
                              <ul className="mb-2">
                                {lesson.documents.map((document) => (
                                  <li key={document._id}>
                                    <a
                                      href={`/api/documents/${document._id}/file`}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {document.originalName}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            )}
                            <form
                              className="mt-2"
                              onSubmit={(event) => handleUploadDocument(event, lesson)}
                            >
                              <label
                                htmlFor={`lesson-document-${lesson._id}`}
                                className="form-label"
                              >
                                PDF document
                              </label>
                              <div className="d-flex flex-wrap gap-2">
                                <input
                                  id={`lesson-document-${lesson._id}`}
                                  name="file"
                                  className="form-control"
                                  type="file"
                                  accept=".pdf,application/pdf"
                                  required
                                  disabled={uploadingLessonId !== null}
                                />
                                <button
                                  className="btn btn-outline-secondary"
                                  type="submit"
                                  disabled={uploadingLessonId !== null}
                                >
                                  {uploadingLessonId === lesson._id
                                    ? 'Uploading...'
                                    : 'Upload PDF'}
                                </button>
                              </div>
                            </form>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No lessons yet.</p>
                    )}
                    <form onSubmit={(event) => handleAddLesson(event, module)}>
                      <div className="mb-2">
                        <label
                          htmlFor={`lesson-title-${module._id}`}
                          className="form-label"
                        >
                          Lesson title
                        </label>
                        <input
                          id={`lesson-title-${module._id}`}
                          name="title"
                          className="form-control"
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label
                          htmlFor={`lesson-video-${module._id}`}
                          className="form-label"
                        >
                          Video URL
                        </label>
                        <input
                          id={`lesson-video-${module._id}`}
                          name="videoUrl"
                          className="form-control"
                          type="url"
                          required
                        />
                      </div>
                      <button className="btn btn-outline-primary" type="submit">
                        Add Lesson
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )
          })}
          {modules.length === 0 && <p>No modules yet.</p>}
        </div>
      </section>
    </main>
  )
}

export default AdminCourseEditor
