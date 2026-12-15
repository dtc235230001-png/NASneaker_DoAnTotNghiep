import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { authService } from '../services/api';
import { syncAuthTokenFromUrl } from '../App';

export default function ProtectedRoute() {
  // Đồng bộ token từ query params URL nếu có
  syncAuthTokenFromUrl();

  const isAuth = authService.isAuthenticated();

  if (!isAuth) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

