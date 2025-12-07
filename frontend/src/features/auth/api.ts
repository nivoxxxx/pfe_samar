/**
 * Auth API Service
 * Handles authentication API calls
 */

import ApiService from '@/services/ApiService';
import endpointConfig from '@/configs/endpoint.config';

export interface LoginRequest {
  email: string;
  password: string;
  recaptchaToken?: string;
}

export interface LoginResponse {
  success: boolean;
  otpId: string;
  maskedContact: string;
  message: string;
}

export interface VerifyOTPRequest {
  email: string;
  otp: string;
  otpId: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  token: string;
  user: {
    email: string;
    roles: string[];
  };
}

export interface CurrentUserResponse {
  success: boolean;
  user: {
    email: string;
    roles: string[];
    name?: string;
    createdAt?: string;
  };
}

export const authApi = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    return ApiService.fetchDataWithAxios<LoginResponse>({
      url: endpointConfig.signIn,
      method: 'post',
      data,
    });
  },

  verifyOtp: async (data: VerifyOTPRequest): Promise<VerifyOTPResponse> => {
    return ApiService.fetchDataWithAxios<VerifyOTPResponse>({
      url: endpointConfig.verifyOtp,
      method: 'post',
      data,
    });
  },

  logout: async (): Promise<void> => {
    return ApiService.fetchDataWithAxios({
      url: endpointConfig.signOut,
      method: 'post',
    });
  },

  getCurrentUser: async (): Promise<CurrentUserResponse> => {
    return ApiService.fetchDataWithAxios<CurrentUserResponse>({
      url: endpointConfig.getCurrentUser,
      method: 'get',
    });
  },
};

