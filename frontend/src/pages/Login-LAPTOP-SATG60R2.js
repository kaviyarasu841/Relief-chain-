import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const DEMO_USERS = [
  { label: 'Admin',     email: 'admin@relief.org',     pass: 'admin123',  role: 'admin',     color: 'bg-blue-50 border-blue-200 hover:bg-blue-100' },
  { label: 'Volunteer', email: 'volunteer@relief.org',  pass: 'vol123',    role: 'volunteer', color: 'bg-green-50 border-green-200 hover:bg-green-100' },
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

 const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: form.email,
        password: form.password
      })
    });

    const data = await res.json();
    console.log(data);

    if (data.success) {
      localStorage.setItem("token", data.token);

      // 🔥 MAIN FIX
      navigate("/dashboard");   
 } else {
      alert("Invalid credentials");
    }

  } catch (err) {
    console.error(err);
    alert("Server error");
  }
};
  const fillDemo = (user) => {
    setForm({ email: user.email, password: user.pass });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 backdrop-blur rounded-2xl mb-4 text-4xl">
            ⛑️
          </div>
          <h1 className="text-3xl font-bold text-white">ReliefChain</h1>
          <p className="text-blue-200 mt-1 text-sm">Blockchain-Verified Disaster Aid</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field pr-12"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
              {loading ? <><div className="spinner" />Signing in...</> : '🔐 Sign In'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs text-gray-500 font-medium mb-3 text-center">DEMO ACCOUNTS — CLICK TO FILL</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map(u => (
                <button
                  key={u.email}
                  onClick={() => fillDemo(u)}
                  className={`text-left p-3 border rounded-xl transition-colors ${u.color}`}
                >
                  <div className="font-semibold text-sm text-gray-800">{u.label}</div>
                  <div className="text-xs text-gray-500 mt-0.5 truncate">{u.email}</div>
                  <div className="text-xs text-gray-400">pw: {u.pass}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 text-center">
            <Link to="/public" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              🌐 View Public Transparency Dashboard →
            </Link>
          </div>
        </div>

        {/* Register link */}
        <p className="text-center mt-4 text-blue-200 text-sm">
          New volunteer?{' '}
          <Link to="/register" className="text-white font-medium underline">Register here</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
