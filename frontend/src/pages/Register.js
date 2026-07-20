import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import toast from 'react-hot-toast';

const Register = () => {
  const [form, setForm] = useState({
    email: '', username: '', first_name: '', last_name: '',
    phone: '', password: '', password2: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Please sign in.');
      navigate('/login');
    } catch (err) {
      if (err.response?.data) {
        setErrors(err.response.data);
      } else {
        toast.error('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const errMsg = (field) => {
    const e = errors[field];
    if (!e) return null;
    const msg = Array.isArray(e) ? e[0] : e;
    return <p className="form-error">⚠ {msg}</p>;
  };

  return (
    <div className="auth-page" style={{ alignItems: 'flex-start', paddingTop: '2rem' }}>
      <div className="auth-card animate-slide-up" style={{ maxWidth: 520 }}>
        {/* Logo */}
        <div className="auth-logo">
          <div className="auth-logo-icon">🚌</div>
          <h1 className="auth-title">Create account</h1>
          <p className="auth-subtitle">Join BusGo and start booking smarter</p>
        </div>

        <hr className="auth-divider" />

        {/* Non-field error */}
        {errors.non_field_errors && (
          <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
            <span className="alert-icon">⚠️</span>
            <span>{errors.non_field_errors}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input name="first_name" className="form-control" placeholder="John"
                value={form.first_name} onChange={handleChange} required />
              {errMsg('first_name')}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input name="last_name" className="form-control" placeholder="Doe"
                value={form.last_name} onChange={handleChange} required />
              {errMsg('last_name')}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input name="email" type="email" className="form-control" placeholder="you@example.com"
              value={form.email} onChange={handleChange} required autoFocus />
            {errMsg('email')}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Username</label>
              <input name="username" className="form-control" placeholder="johndoe"
                value={form.username} onChange={handleChange} required />
              {errMsg('username')}
            </div>
            <div className="form-group">
              <label className="form-label">Phone (optional)</label>
              <input name="phone" className="form-control" placeholder="+91 9999999999"
                value={form.phone} onChange={handleChange} />
              {errMsg('phone')}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <input name="password" type="password" className="form-control" placeholder="••••••••"
                value={form.password} onChange={handleChange} required />
              {errMsg('password')}
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input name="password2" type="password" className="form-control" placeholder="••••••••"
                value={form.password2} onChange={handleChange} required />
              {errMsg('password2')}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: '0.5rem' }} disabled={loading}>
            {loading ? '⏳ Creating account...' : 'Create Account →'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">Sign in</Link>
        </div>
        <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
          <Link to="/" className="btn btn-ghost btn-sm" style={{ color: 'var(--neutral-400)', fontSize: '0.82rem' }}>
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;