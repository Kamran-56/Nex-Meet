import './App.css';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Authentication from './pages/Authentication';
import { AuthProvider } from './contexts/authContext';
import VideoMeet from './pages/VideoMeet';

function App() {

  return (
    <>
    <Router>
    <AuthProvider>
    <Routes>
      <Route  path='/' element={<LandingPage />} />

      <Route  path='/auth' element={<Authentication />} />

      <Route path='/:url' element={<VideoMeet />} />
    </Routes>
    </AuthProvider>
    </Router>
    </>
  )
}

export default App

/*Router is the parent, so AuthProvider can use useNavigate().



AuthProvider wraps Routes, so both LandingPage and Authentication can access AuthContext.



Authentication is inside the provider, so it should receive handleRegister and handleLogin. */