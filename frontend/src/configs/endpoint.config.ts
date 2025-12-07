export const apiPrefix = '/api'

const endpointConfig = {
    signIn: '/v1/auth/login',
    signOut: '/v1/auth/logout',
    signUp: '/sign-up', // Not used - no signup endpoint
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
    verifyOtp: '/v1/auth/verify-otp',
    getCurrentUser: '/v1/users/me',
}

export default endpointConfig
