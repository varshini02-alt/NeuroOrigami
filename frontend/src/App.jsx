import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import UserDashboard from './pages/UserDashboard.jsx'
import DifficultySelect from './pages/DifficultySelect.jsx'
import OrigamiIntro from './pages/OrigamiIntro.jsx'
import LearningSession from './pages/LearningSession.jsx'
import FinalReport from './pages/FinalReport.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route path="/dashboard" element={
        <ProtectedRoute role="user"><UserDashboard /></ProtectedRoute>
      } />
      <Route path="/difficulty/:level" element={
        <ProtectedRoute role="user"><DifficultySelect /></ProtectedRoute>
      } />
      <Route path="/origami/:id" element={
        <ProtectedRoute role="user"><OrigamiIntro /></ProtectedRoute>
      } />
      <Route path="/session/:sessionId" element={
        <ProtectedRoute role="user"><LearningSession /></ProtectedRoute>
      } />
      <Route path="/session/:sessionId/report" element={
        <ProtectedRoute role="user"><FinalReport /></ProtectedRoute>
      } />

      <Route path="/admin/dashboard" element={
        <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
