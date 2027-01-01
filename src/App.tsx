import { HashRouter, Navigate, Routes, Route } from 'react-router-dom'
import LoginPage from './features/auth/LoginPage'
import ProtectedRoute from './features/auth/ProtectedRoute'
import DashboardPage from './features/dashboard/DashboardPage'
import MuscleGroupsPage from './features/muscle-groups/MuscleGroupsPage'
import EquipmentPage from './features/equipment/EquipmentPage'
import ExercisesPage from './features/exercises/ExercisePage'
import ProfilePage from './features/profile/ProfilePage'
import WorkoutsPage from './features/workouts/WorkoutsPage'
import SessionLogPage from './features/workouts/SessionLogPage'
import SessionExercisePage from './features/workouts/SessionExercisePage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/muscle-groups" element={<ProtectedRoute><MuscleGroupsPage /></ProtectedRoute>} />
        <Route path="/equipment" element={<ProtectedRoute><EquipmentPage /></ProtectedRoute>} />
        <Route path="/exercises" element={<ProtectedRoute><ExercisesPage /></ProtectedRoute>} />
        <Route path="/workouts" element={<ProtectedRoute><WorkoutsPage /></ProtectedRoute>} />
        <Route path="/workouts/session/:id" element={<ProtectedRoute><SessionLogPage /></ProtectedRoute>} />
        <Route path="/workouts/session/:sessionId/exercise/:loggedExerciseId" element={<ProtectedRoute><SessionExercisePage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </HashRouter>
  )
}
