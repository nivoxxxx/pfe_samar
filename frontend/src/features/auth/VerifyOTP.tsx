/**
 * OTP Verification Component
 * Handles OTP input and verification
 */

import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import ApiService from '@/services/ApiService';
import endpointConfig from '@/configs/endpoint.config';
import { TOKEN_NAME_IN_STORAGE } from '@/constants/api.constant';
import appConfig from '@/configs/app.config';

interface VerifyOTPResponse {
  success: boolean;
  token: string;
  user: {
    email: string;
    roles: string[];
  };
}

export default function VerifyOTP() {
  const navigate = useNavigate();
  const location = useLocation();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const otpId = location.state?.otpId;
  const email = location.state?.email;
  const maskedContact = location.state?.maskedContact;

  useEffect(() => {
    if (!otpId || !email) {
      navigate('/sign-in');
    }
    // Focus first input
    inputRefs.current[0]?.focus();
  }, [otpId, email, navigate]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      if (/^\d$/.test(pastedData[i])) {
        newOtp[i] = pastedData[i];
      }
    }
    setOtp(newOtp);
    // Focus last filled input or first empty
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpString = otp.join('');

    if (otpString.length !== 6) {
      setError('Please enter a 6-digit OTP');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await ApiService.fetchDataWithAxios<VerifyOTPResponse>({
        url: endpointConfig.verifyOtp,
        method: 'post',
        data: {
          email,
          otp: otpString,
          otpId,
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
      setError(err.response?.data?.error?.message || 'OTP verification failed. Please try again.');
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-2">Verify OTP</h2>
        <p className="text-sm text-gray-600 text-center mb-6">
          Enter the 6-digit code sent to {maskedContact || email}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center gap-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="w-12 h-12 text-center text-xl font-semibold border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || otp.join('').length !== 6}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-600 text-center">
          Didn't receive the code? Check your email or contact support.
        </p>
      </div>
    </div>
  );
}

