/**
 * Protected Dashboard Page
 * Example protected page that calls the API
 */

import { useEffect, useState } from 'react';
import { authApi, CurrentUserResponse } from '@/features/auth/api';

export default function Dashboard() {
  const [user, setUser] = useState<CurrentUserResponse['user'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await authApi.getCurrentUser();
        setUser(response.user);
      } catch (err: any) {
        setError(err.response?.data?.error?.message || 'Failed to load user data');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Welcome!</h2>
        
        {user && (
          <div className="space-y-2">
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Roles:</strong> {user.roles?.join(', ') || 'None'}</p>
            {user.name && <p><strong>Name:</strong> {user.name}</p>}
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 rounded">
          <p className="text-sm text-blue-800">
            This is a protected dashboard page. You can add more features here.
          </p>
        </div>
      </div>
    </div>
  );
}

