import React from 'react'
import { Link } from 'react-router-dom'

function CourseCard({ course }) {
  return (
    <div className="col">
      <article className="card h-100">
        {course.image && (
          <img src={course.image} className="card-img-top" alt={course.title} />
        )}
        <div className="card-body d-flex flex-column">
          <h2 className="h5 card-title">{course.title}</h2>
          <p className="card-text">{course.description}</p>
          <Link className="btn btn-primary mt-auto align-self-start" to={`/my-courses/${course._id}`}>
            Open course
          </Link>
        </div>
      </article>
    </div>
  )
}

export default CourseCard
