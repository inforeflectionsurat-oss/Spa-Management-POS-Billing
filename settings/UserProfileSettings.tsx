import React from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { User, Shield, History } from 'lucide-react';

const UserProfileSettings: React.FC = () => {
  const { settings } = useAppContext();
  const { userProfile } = settings;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">User Profile</h2>

      <Card title="Personal Information" icon={<User size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
            <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md font-medium">{userProfile.userName}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{userProfile.userEmail}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
            <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{userProfile.userPhone}</p>
          </div>
        </div>
      </Card>

      <Card title="Assigned Roles & Permissions" icon={<Shield size={20} />}>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Your Roles</label>
          <div className="flex flex-wrap gap-2">
            {userProfile.userRoles.map((role, index) => (
              <span key={index} className="px-3 py-1 bg-teal-100 dark:bg-teal-800 text-teal-800 dark:text-teal-200 rounded-full text-sm font-semibold">
                {role}
              </span>
            ))}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Your permissions are determined by these roles. Contact an administrator to modify your roles.
          </p>
        </div>
      </Card>

      <Card title="Login History" icon={<History size={20} />}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Date & Time</th>
                <th className="p-2">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {userProfile.loginHistory.length > 0 ? (
                userProfile.loginHistory.map((log, index) => (
                  <tr key={index} className="border-b dark:border-gray-700">
                    <td className="p-2">{new Date(log.date).toLocaleString()}</td>
                    <td className="p-2">{log.ipAddress}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="p-4 text-center text-gray-500">No login history available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default UserProfileSettings;