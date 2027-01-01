import React, { useEffect, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import api from '../services/api.js'

async function requestJson(url, options) {
  const response = await api(url, options)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function getYouTubeEmbedUrl(videoUrl) {
  try {
    const url = new URL(videoUrl)
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase()
    let videoId

    if (hostname === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0]
    } else if (
      ['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(hostname)
    ) {
      const pathParts = url.pathname.split('/').filter(Boolean)
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v')
      } else if (['embed', 'shorts', 'live'].includes(pathParts[0])) {
        videoId = pathParts[1]
      }
    }

    return videoId ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}` : null
  } catch (error) {
    return null
  }
}

function SummaryContent({ summary }) {
  const content = []
  let bulletItems = []

  function addBulletList(key) {
    if (bulletItems.length > 0) {
      content.push(
        <ul key={key}>
          {bulletItems.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>,
      )
      bulletItems = []
    }
  }

  summary.split(/\r?\n/).forEach((line, index) => {
    const trimmedLine = line.trim()
    const bullet = trimmedLine.match(/^[-*]\s+(.+)$/)
    if (bullet) {
      bulletItems.push(bullet[1])
      return
    }

    addBulletList(`list-${index}`)
    if (!trimmedLine) {
      return
    }

    const markdownHeading = trimmedLine.match(/^#{1,6}\s+(.+)$/)
    const plainHeading = trimmedLine.match(
      /^(Overview|Important Concepts|Key Takeaways|Important Terminology):?$/i,
    )
    const heading = markdownHeading || plainHeading
    if (heading) {
      content.push(<h4 key={`heading-${index}`}>{heading[1]}</h4>)
    } else {
      content.push(<p key={`paragraph-${index}`}>{trimmedLine}</p>)
    }
  })
  addBulletList('list-end')

  return <div>{content}</div>
}

function LessonPage() {
  const { lessonId } = useParams()
  const { modules, completedLessonIds, setCompletedLessonIds } = useOutletContext()
  const [isSaving, setIsSaving] = useState(false)
  const [documents, setDocuments] = useState([])
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true)
  const [summaries, setSummaries] = useState({})
  const [summaryErrors, setSummaryErrors] = useState({})
  const [summarisingDocumentId, setSummarisingDocumentId] = useState(null)
  const [error, setError] = useState('')
  const lesson = modules
    .flatMap((module) => module.lessons)
    .find((item) => item._id === lessonId)
  const isCompleted = completedLessonIds.includes(lessonId)
  const youtubeEmbedUrl = lesson?.videoUrl
    ? getYouTubeEmbedUrl(lesson.videoUrl)
    : null

  useEffect(() => {
    let isCurrentLesson = true

    async function loadDocuments() {
      setDocuments([])
      setIsLoadingDocuments(true)
      setError('')
      try {
        const lessonDocuments = await requestJson(`/api/lessons/${lessonId}/documents`)
        if (isCurrentLesson) {
          setDocuments(lessonDocuments)
        }
      } catch (requestError) {
        if (isCurrentLesson) {
          setError(requestError.message || 'Could not load lesson documents')
        }
      } finally {
        if (isCurrentLesson) {
          setIsLoadingDocuments(false)
        }
      }
    }

    loadDocuments()
    return () => {
      isCurrentLesson = false
    }
  }, [lessonId])

  async function handleMarkComplete() {
    setError('')
    setIsSaving(true)
    try {
      await requestJson(`/api/lessons/${lessonId}/progress`, { method: 'POST' })
      setCompletedLessonIds((currentIds) =>
        currentIds.includes(lessonId) ? currentIds : [...currentIds, lessonId],
      )
    } catch (requestError) {
      setError(requestError.message || 'Could not update lesson progress')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSummarise(documentId) {
    setSummaryErrors((currentErrors) => ({ ...currentErrors, [documentId]: '' }))
    setSummarisingDocumentId(documentId)

    try {
      const result = await requestJson(`/api/documents/${documentId}/summarise`, {
        method: 'POST',
      })
      setSummaries((currentSummaries) => ({
        ...currentSummaries,
        [documentId]: result.summary,
      }))
    } catch (requestError) {
      setSummaryErrors((currentErrors) => ({
        ...currentErrors,
        [documentId]: requestError.message || 'Could not summarise document',
      }))
    } finally {
      setSummarisingDocumentId(null)
    }
  }

  if (!lesson) {
    return <p>This lesson could not be found in the course.</p>
  }

  return (
    <article>
      <h2 className="h3">{lesson.title}</h2>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {youtubeEmbedUrl ? (
        <div className="ratio ratio-16x9 mb-3">
          <iframe
            src={youtubeEmbedUrl}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : lesson.videoUrl ? (
        <div className="mb-3">
          <video className="w-100" controls src={lesson.videoUrl}>
            Your browser does not support video playback.
          </video>
        </div>
      ) : (
        <p>No video is available for this lesson.</p>
      )}
      <section className="mb-4">
        <h3 className="h5">Lesson documents</h3>
        {isLoadingDocuments ? (
          <p>Loading documents...</p>
        ) : documents.length > 0 ? (
          <ul className="list-group">
            {documents.map((document) => (
              <li
                className="list-group-item d-flex justify-content-between align-items-center"
                key={document._id}
              >
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span>{document.originalName}</span>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <a
                      href={`/api/documents/${document._id}/file`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Read
                    </a>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      type="button"
                      onClick={() => handleSummarise(document._id)}
                      disabled={summarisingDocumentId !== null}
                    >
                      {summarisingDocumentId === document._id ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          />
                          Summarising...
                        </>
                      ) : (
                        'Summarise with AI'
                      )}
                    </button>
                  </div>
                </div>
                {summaryErrors[document._id] && (
                  <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {summaryErrors[document._id]}
                  </div>
                )}
                {summaries[document._id] && (
                  <div className="card mt-3">
                    <div className="card-body">
                      <SummaryContent summary={summaries[document._id]} />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>No documents are available for this lesson.</p>
        )}
      </section>
      {isCompleted ? (
        <p className="text-success">Lesson completed &#10003;</p>
      ) : (
        <button
          className="btn btn-primary"
          type="button"
          onClick={handleMarkComplete}
          disabled={isSaving}
        >
          {isSaving ? 'Saving...' : 'Mark as complete'}
        </button>
      )}
    </article>
  )
}

export default LessonPage
