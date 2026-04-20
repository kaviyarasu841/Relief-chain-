import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
    <div className="text-center">
      <div className="text-8xl mb-4">🔍</div>
      <h1 className="text-4xl font-bold text-gray-900 mb-2">404</h1>
      <p className="text-gray-500 mb-6">This page doesn't exist in the relief system.</p>
      <div className="flex gap-3 justify-center">
        <Link to="/dashboard" className="btn-primary">🏠 Go to Dashboard</Link>
        <Link to="/public"    className="btn-secondary">🌐 Public View</Link>
      </div>
    </div>
  </div>
);

export default NotFound;
