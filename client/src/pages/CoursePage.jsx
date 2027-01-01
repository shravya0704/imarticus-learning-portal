import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'
import course from '../data/course.js'

async function requestJson(url, options) {
  const response = await api(url, options)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function CoursePage() {
  const { slug } = useParams()
  const [openModule, setOpenModule] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleApplication(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const application = {
      name: formData.get('name').trim(),
      email: formData.get('email').trim(),
      phone: formData.get('phone').trim(),
      educationLevel: formData.get('educationLevel'),
      courseTitle: course.title,
    }
    const phoneDigits = application.phone.replace(/\D/g, '')

    if (!application.name || !application.email || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError('Enter your name, a valid email, and a valid phone number.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await requestJson('/api/enrollments/apply', {
        method: 'POST',
        body: JSON.stringify(application),
      })
      setSuccess(result.message || 'Your application has been received.')
      form.reset()
    } catch (requestError) {
      setError(requestError.message || 'Could not submit your application')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (slug !== course.slug) {
    return (
      <main className="container py-5">
        <h1>Program not found</h1>
        <Link to="/">Return to Imarticus Learning Portal</Link>
      </main>
    )
  }

  return (
    <>
      <nav className="navbar bg-white border-bottom sticky-top">
        <div className="container flex-wrap gap-3">
          <Link className="navbar-brand fw-bold" to="/">
            Imarticus Learning
          </Link>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <a className="nav-link" href="#overview">Overview</a>
            <a className="nav-link" href="#curriculum">Curriculum</a>
            <a className="nav-link" href="#careers">Careers</a>
            <a className="nav-link" href="#testimonials">Testimonials</a>
            <a className="btn btn-primary btn-sm" href="#application">Enquire Now</a>
          </div>
        </div>
      </nav>

      <main>
        <section className="bg-light py-5">
          <div className="container py-lg-5">
            <div className="row align-items-center g-4">
              <div className="col-lg-8">
                <p className="text-primary fw-semibold">Learn. Apply. Grow.</p>
                <h1 className="display-5 fw-bold">{course.title}</h1>
                <p className="lead">{course.description}</p>
                <a className="btn btn-primary btn-lg" href="#application">
                  Apply Now
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="overview" className="container py-5">
          <h2 className="mb-3">Program Overview</h2>
          {course.overview.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        <section className="bg-light py-5">
          <div className="container">
            <h2 className="mb-4">Program Highlights</h2>
            <div className="row row-cols-1 row-cols-md-3 g-3">
              {course.highlights.map((highlight) => (
                <div className="col" key={highlight.title}>
                  <article className="card h-100">
                    <div className="card-body">
                      <h3 className="h5">{highlight.title}</h3>
                      <p className="mb-0">{highlight.description}</p>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="curriculum" className="container py-5">
          <h2 className="mb-4">Curriculum</h2>
          <div className="accordion">
            {course.curriculum.map((module, index) => {
              const isOpen = openModule === index
              return (
                <div className="accordion-item" key={module.title}>
                  <h3 className="accordion-header">
                    <button
                      className={`accordion-button ${isOpen ? '' : 'collapsed'}`}
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenModule(isOpen ? -1 : index)}
                    >
                      {module.title}
                    </button>
                  </h3>
                  <div className={`accordion-collapse collapse ${isOpen ? 'show' : ''}`}>
                    <div className="accordion-body">
                      <ul className="mb-0">
                        {module.topics.map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section id="careers" className="bg-light py-5">
          <div className="container">
            <h2 className="mb-3">Career Pathways</h2>
            <p>Build skills that can support a range of data-focused roles, including:</p>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
              {course.careers.map((career) => (
                <div className="col" key={career}>
                  <div className="card h-100">
                    <div className="card-body fw-semibold">{career}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="testimonials" className="container py-5">
          <h2 className="mb-4">Testimonials</h2>
          <div className="row row-cols-1 row-cols-md-2 g-3">
            {course.testimonials.map((testimonial, index) => (
              <div className="col" key={index}>
                <figure className="card h-100 mb-0">
                  <div className="card-body">
                    <blockquote className="blockquote">
                      <p>{testimonial.quote}</p>
                    </blockquote>
                    <figcaption className="blockquote-footer mb-0">
                      {testimonial.name}, {testimonial.role}
                    </figcaption>
                  </div>
                </figure>
              </div>
            ))}
          </div>
        </section>

        <section id="application" className="bg-light py-5">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-12 col-lg-8">
                <h2 className="mb-3">Apply to the Program</h2>
                <p>Share your details and our team can follow up about the program.</p>
                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="alert alert-success" role="status">
                    {success}
                  </div>
                )}
                <form className="card" onSubmit={handleApplication}>
                  <div className="card-body">
                    <div className="mb-3">
                      <label htmlFor="applicant-name" className="form-label">Name</label>
                      <input
                        id="applicant-name"
                        name="name"
                        className="form-control"
                        autoComplete="name"
                        maxLength="100"
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="applicant-email" className="form-label">Email</label>
                      <input
                        id="applicant-email"
                        name="email"
                        className="form-control"
                        type="email"
                        autoComplete="email"
                        maxLength="254"
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="applicant-phone" className="form-label">Phone</label>
                      <input
                        id="applicant-phone"
                        name="phone"
                        className="form-control"
                        type="tel"
                        autoComplete="tel"
                        pattern="[+]?[0-9(). -]{7,20}"
                        title="Enter a valid phone number."
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="education-level" className="form-label">
                        Education level
                      </label>
                      <select
                        id="education-level"
                        name="educationLevel"
                        className="form-select"
                        defaultValue=""
                        required
                      >
                        <option value="" disabled>Select your education level</option>
                        {course.educationLevels.map((level) => (
                          <option value={level.value} key={level.value}>
                            {level.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Application'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-dark text-white py-4">
        <div className="container">
          <p className="mb-0">Imarticus Learning Portal</p>
        </div>
      </footer>
    </>
  )
}

export default CoursePage
