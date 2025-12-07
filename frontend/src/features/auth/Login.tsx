/**
 * Login Component
 * Handles email + password login and returns JWT token
 * TODO: Add Google reCAPTCHA integration
 */

import { useState } from 'react';
import { useNavigate } from 'react-router';
import ApiService from '@/services/ApiService';
import endpointConfig from '@/configs/endpoint.config';
import { TOKEN_NAME_IN_STORAGE } from '@/constants/api.constant';
import appConfig from '@/configs/app.config';

interface LoginResponse {
  success: boolean;
  token: string;
  user: {
    email: string;
    name?: string;
    roles: string[];
    userId?: string;
  };
}

interface LoginFormData {
  email: string;
  password: string;
  recaptchaToken?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TODO: Initialize Google reCAPTCHA
  // useEffect(() => {
  //   const script = document.createElement('script');
  //   script.src = `https://www.google.com/recaptcha/api.js?render=${appConfig.recaptchaSiteKey}`;
  //   script.async = true;
  //   script.defer = true;
  //   document.body.appendChild(script);
  // }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // TODO: Get reCAPTCHA token
      // const recaptchaToken = await window.grecaptcha.execute(
      //   appConfig.recaptchaSiteKey,
      //   { action: 'login' }
      // );

      const response = await ApiService.fetchDataWithAxios<LoginResponse>({
        url: endpointConfig.signIn,
        method: 'post',
        data: {
          email: formData.email,
          password: formData.password,
          recaptchaToken: formData.recaptchaToken || 'dev-token', // TODO: Replace with real token
        },
      });

      if (response.success && response.token) {
        // Store token
        if (appConfig.accessTokenPersistStrategy === 'localStorage') {
          localStorage.setItem(TOKEN_NAME_IN_STORAGE, response.token);
        } else if (appConfig.accessTokenPersistStrategy === 'sessionStorage') {
          sessionStorage.setItem(TOKEN_NAME_IN_STORAGE, response.token);
        }

        // Navigate to dashboard
        navigate(appConfig.authenticatedEntryPath);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">Login</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="your.email@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your password"
            />
          </div>

          {/* TODO: Add reCAPTCHA widget */}
          {/* <div className="g-recaptcha" data-sitekey={appConfig.recaptchaSiteKey}></div> */}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-600 text-center">
          Note: This is a pre-sales platform. No signup available.
        </p>
      </div>
    </div>
  );
}

