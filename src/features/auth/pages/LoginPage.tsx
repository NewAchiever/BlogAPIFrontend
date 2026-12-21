import React, { useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import type { LoginFormData, LoginResponse } from '../types';
import { PATHS } from '@/routes/routes.config';
import { useAuth } from '@/app/context/AuthContext';
import usePageTitle from '@/shared/hooks/usePageTitle';
import { saveAuthToken } from '@/utils/authToken';
import { MindLeafBadge } from '@/assets/logos/MindLeafBadge';
import { MindLeafLogo } from '@/assets/logos/MindLeafLogo';
export default function Login() {
  const { setUser, isLoggedIn, callAPI } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const message = location.state?.message;
  const type = location.state?.type;
  const [searchParams] = useSearchParams();

  usePageTitle('Login');
  // 1. Manage form field state with explicit types
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const err = searchParams.get('mes');

  // 2. Strongly typed change handler
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  
  // 3. Strongly typed submission handler
  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {    
        
      const response = await callAPI('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
       
        body: JSON.stringify(formData),
      });
      
      

      if (!response.success) {
        throw new Error('Authentication failed');
      }

      const user: LoginResponse = response.data;
      setUser(user);
      if (response.data?.token) {
          saveAuthToken(
              response.data.token,
              response.data.expiresIn
          );
      }

      
      // Redirect or update application auth state here
      navigate(PATHS.BLOG, { 
        state: { showWelcome: true, isFirstLogin: response.data.isFirstLogin },
        replace: true }
      );
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    
    <div style={styles.container}>
      {message && 
      <div className={`max-w-[400px] w-full my-5 alert ${type === 'error' ? 'alert-danger' : 'alert-success'}`}>
          {message}
      </div>}
      <div style={styles.card}>
        <div className='flex flex-col items-center p-5 '><MindLeafLogo showTagline={false}/></div>
        <div className='p-8 pt-0'>
        <h2 style={styles.title}>Sign In</h2>
        
        {error && <div style={styles.errorAlert}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor="email" style={styles.label}>Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              style={styles.input}
              placeholder="you@example.com"
            />
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor="password" style={styles.label}>Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              style={styles.input}
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading} 
            style={{
              ...styles.button,
              opacity: isLoading ? 0.7 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={styles.footerText}>
          Don't have an account? <a href="/signup" style={styles.link}>Sign Up</a>
        </p>
        </div>
      </div>
    </div>
  );
};

// Inline styling template for ease of use
const styles: Record<string, React.CSSProperties> = {
  
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'column',
    flexGrow: '1',
    backgroundColor: '#f3f4f6',
    fontFamily: 'system-ui, sans-serif'
  },
  card: {
    width: '100%',
    maxWidth: '400px',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  },
  footerText: {
    textAlign: 'center',
    fontSize: '0.875rem',
    color: '#4b5563',
    marginTop: '1.5rem',
    marginBottom: 0,
    },
    link: {
    color: '#2563eb',
    textDecoration: 'none',
    fontWeight: '500',
    },
  title: {
    margin: '0 0 1.5rem 0',
    fontSize: '1.75rem',
    textAlign: 'center',
    color: '#1f2937'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: 500,
    color: '#4b5563'
  },
  input: {
    padding: '0.75rem',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '1rem',
    outline: 'none',
  },
  button: {
    padding: '0.75rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontSize: '1rem',
    fontWeight: 600,
    marginTop: '0.5rem',
    transition: 'background-color 0.2s'
  },
  errorAlert: {
    padding: '0.75rem',
    borderRadius: '6px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    fontSize: '0.875rem',
    marginBottom: '1rem',
    border: '1px solid #fca5a5'
  }
};
