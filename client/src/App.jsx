import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminCourseEditor from './pages/AdminCourseEditor.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import CoursePage from './pages/CoursePage.jsx'
import LearnerCoursePage from './pages/LearnerCoursePage.jsx'
import LearnerDashboard from './pages/LearnerDashboard.jsx'
import LessonPage from './pages/LessonPage.jsx'
import Login from './pages/Login.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <main className="container py-4">
              <h1>Imarticus Learning Portal</h1>
            </main>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/courses/:id" element={<AdminCourseEditor />} />
        <Route path="/my-courses" element={<LearnerDashboard />} />
        <Route path="/programs/:slug" element={<CoursePage />} />
        <Route path="/my-courses/:id" element={<LearnerCoursePage />}>
          <Route index element={<p>Select a lesson from the course sidebar.</p>} />
          <Route path="lessons/:lessonId" element={<LessonPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
