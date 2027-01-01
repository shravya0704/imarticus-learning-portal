import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminCourseEditor from './pages/AdminCourseEditor.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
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
        <Route
          path="/my-courses"
          element={
            <main className="container py-4">
              <h1>My Courses</h1>
            </main>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
