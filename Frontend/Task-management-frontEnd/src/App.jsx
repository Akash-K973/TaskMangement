import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Login from "./Components/login";
import Dashboard from "./Components/dashboard";

// Protected Route wrapper / Authenticator helper
const AuthRedirect = () => {
  const user = localStorage.getItem("user");
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Navigate to="/login" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Base route redirecting based on auth status */}
        <Route path="/" element={<AuthRedirect />} />
        
        {/* Auth routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* Fallback redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
