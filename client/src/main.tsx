import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Profile from './pages/Profile'
import AdminLogin from './pages/admin/AdminLogin'
import AdminLayout from './pages/admin/AdminLayout'
import Overview from './pages/admin/Overview'
import { AuthProvider } from './AuthContext'
import Students from './pages/admin/Students'
import Complaints from './pages/Complaints'
import AdminComplaints from './pages/admin/AdminComplaints'
import MisIdUpload from "./pages/admin/MisIdUpload"
import AdminPosts from "./pages/admin/AdminPosts";
import Chat from './pages/Chat';
import UserLayout from './pages/UserLayout';
import MyChats from './pages/MyChats';
import ReviewClaims from './pages/ReviewClaims';
import MyPosts from './pages/MyPosts';
import ForgotPassword from './pages/ForgotPassword';

import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          
             <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/complaints" element={<Complaints />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
                        <Route path="students" element={<Students />} />
                                    <Route path="complaints" element={<AdminComplaints />} />
                                    <Route path="mis-ids" element={<MisIdUpload />} />
                                    <Route path="posts" element={<AdminPosts />} />
                                    
          </Route>
          <Route path="/chat/:userId/:postId" element={<Chat />} />
          <Route path="/profile" element={<UserLayout />}>
  <Route index element={<Profile />} />
  <Route path="chats" element={<MyChats />} />
  <Route path="claims" element={<ReviewClaims />} />
  <Route path="posts" element={<MyPosts />} />
</Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)