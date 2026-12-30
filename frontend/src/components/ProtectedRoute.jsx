import { Navigate } from 'react-router-dom'

// Guards routes by role, per project requirement: "normal users must not access admin pages."
export default function ProtectedRoute({ role, children }) {
  const token = localStorage.getItem('neuroorigami_token')
  const storedRole = localStorage.getItem('neuroorigami_role')

  if (!token) {
    return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />
  }
  if (storedRole !== role) {
    return <Navigate to="/" replace />
  }
  return children
}
