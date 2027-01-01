import React from 'react'
import { NavLink } from 'react-router-dom'

function Sidebar({ courseId, modules, completedLessonIds }) {
  if (modules.length === 0) {
    return <p>No modules are available for this course yet.</p>
  }

  return (
    <nav aria-label="Course lessons">
      <div className="list-group">
        {modules.map((module) => (
          <section className="list-group-item" key={module._id}>
            <h2 className="h6">{module.title}</h2>
            {module.lessons.length > 0 ? (
              <ul className="list-unstyled mb-0">
                {module.lessons.map((lesson) => {
                  const isCompleted = completedLessonIds.includes(String(lesson._id))

                  return (
                    <li key={lesson._id}>
                      <NavLink
                        className={({ isActive }) =>
                          `d-flex justify-content-between gap-2 py-1 ${
                            isActive ? 'fw-semibold' : ''
                          }`
                        }
                        to={`/my-courses/${courseId}/lessons/${lesson._id}`}
                      >
                        <span>{lesson.title}</span>
                        {isCompleted && (
                          <span className="text-success" aria-label="Completed">
                            &#10003;
                          </span>
                        )}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="small mb-0">No lessons yet.</p>
            )}
          </section>
        ))}
      </div>
    </nav>
  )
}

export default Sidebar
