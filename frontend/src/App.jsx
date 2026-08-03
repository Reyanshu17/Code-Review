import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import SnippetEditor from './pages/SnippetEditor';
import Analytics from './pages/Analytics';
import Auth from './pages/Auth';

function AppRoutes() {
  const { user } = useAuth();
  return (
    <>
      <Navbar />
      <div className="container">
        <Routes>
          <Route path="/auth" element={!user ? <Auth /> : <Navigate to="/" />} />
          <Route path="/" element={user ? <Dashboard /> : <Navigate to="/auth" />} />
          <Route path="/snippet/new" element={user ? <SnippetEditor /> : <Navigate to="/auth" />} />
          <Route path="/snippet/:id" element={user ? <SnippetEditor /> : <Navigate to="/auth" />} />
          <Route path="/profile/:username" element={user ? <Analytics /> : <Navigate to="/auth" />} />
        </Routes>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
