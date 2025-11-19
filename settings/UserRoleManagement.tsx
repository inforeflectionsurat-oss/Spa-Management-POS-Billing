import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Users, UserPlus, ShieldPlus, Lock, Settings as SettingsIcon, X } from 'lucide-react';
import type { User, Role } from '../types';

const UserRoleManagement: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localUserRoleManagement, setLocalUserRoleManagement] = useState(settings.userRoleManagement);
  
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState<Omit<User, 'id' | 'isActive'>>({ name: '', email: '', role: '' });

  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRolePermissions, setNewRolePermissions] = useState<Role['permissions']>(() => ({
    dashboard: 'read', billing: 'none', appointments: 'none', customers: 'none', services: 'none',
    employees: 'none', memberships: 'none', expenses: 'none', reports: 'none', settings: 'none',
  }));

  const handleUserInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewUser(prev => ({ ...prev, [name]: value }));
  };

  const handleAddUser = () => {
    if (!newUser.name || !newUser.email || !newUser.role) {
      alert('Please fill all user fields.');
      return;
    }
    const userToAdd: User = { ...newUser, id: `U-${Date.now()}`, isActive: true };
    setLocalUserRoleManagement(prev => ({ ...prev, users: [...prev.users, userToAdd] }));
    setNewUser({ name: '', email: '', role: '' });
    setShowAddUserModal(false);
  };

  const handleRoleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewRoleName(e.target.value);
  };

  const handlePermissionChange = (module: keyof Role['permissions'], level: Role['permissions'][keyof Role['permissions']]) => {
    setNewRolePermissions(prev => ({ ...prev, [module]: level }));
  };

  const handleAddRole = () => {
    if (!newRoleName) {
      alert('Role name is required.');
      return;
    }
    const roleToAdd: Role = { id: `R-${Date.now()}`, name: newRoleName, permissions: newRolePermissions };
    setLocalUserRoleManagement(prev => ({ ...prev, roles: [...prev.roles, roleToAdd] }));
    setNewRoleName('');
    setNewRolePermissions({ // Reset to default permissions
      dashboard: 'read', billing: 'none', appointments: 'none', customers: 'none', services: 'none',
      employees: 'none', memberships: 'none', expenses: 'none', reports: 'none', settings: 'none',
    });
    setShowAddRoleModal(false);
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, userRoleManagement: localUserRoleManagement }));
    alert('User & Role Management Settings saved successfully!');
  };

  const permissionLevels = ['none', 'read', 'write'];
  const modules: Array<keyof Role['permissions']> = ['dashboard', 'billing', 'appointments', 'customers', 'services', 'employees', 'memberships', 'expenses', 'reports', 'settings'];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">User & Role Management</h2>

      <Card title="All Users" icon={<Users size={20} />}>
        <div className="mb-4 text-right">
          <button onClick={() => setShowAddUserModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2 ml-auto">
            <UserPlus size={20} /><span>Add User</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Name</th>
                <th className="p-2">Email</th>
                <th className="p-2">Role</th>
                <th className="p-2">Status</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {localUserRoleManagement.users.map(user => (
                <tr key={user.id} className="border-b dark:border-gray-700">
                  <td className="p-2">{user.name}</td>
                  <td className="p-2">{user.email}</td>
                  <td className="p-2">{user.role}</td>
                  <td className="p-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${user.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-2">
                    {/* Placeholder for Edit/Deactivate */}
                    <button className="text-blue-500 hover:text-blue-700 mr-2">Edit</button>
                    <button className="text-red-500 hover:text-red-700">Deactivate</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Custom Roles" icon={<ShieldPlus size={20} />}>
        <div className="mb-4 text-right">
          <button onClick={() => setShowAddRoleModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2 ml-auto">
            <ShieldPlus size={20} /><span>Create Role</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Role Name</th>
                <th className="p-2">Permissions Overview</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {localUserRoleManagement.roles.map(role => (
                <tr key={role.id} className="border-b dark:border-gray-700">
                  <td className="p-2 font-medium">{role.name}</td>
                  <td className="p-2 text-xs">
                    {Object.entries(role.permissions)
                      .filter(([, level]) => level !== 'none')
                      .map(([module, level]) => `${module}: ${level}`).join(', ') || 'No specific permissions'}
                  </td>
                  <td className="p-2">
                    {/* Placeholder for Edit/Delete Role */}
                    <button className="text-blue-500 hover:text-blue-700 mr-2">Edit</button>
                    <button className="text-red-500 hover:text-red-700">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Security Controls" icon={<Lock size={20} />}>
        <div className="space-y-4">
          <label className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            <span>Enable Password Reset for Users</span>
            <input 
              type="checkbox" 
              checked={localUserRoleManagement.passwordResetEnabled} 
              onChange={(e) => setLocalUserRoleManagement(prev => ({ ...prev, passwordResetEnabled: e.target.checked }))} 
              className="form-checkbox h-5 w-5 text-teal-600" 
            />
          </label>
          <label className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            <span>Enable Two-Factor Authentication (2FA)</span>
            <input 
              type="checkbox" 
              checked={localUserRoleManagement.twoFactorAuthEnabled} 
              onChange={(e) => setLocalUserRoleManagement(prev => ({ ...prev, twoFactorAuthEnabled: e.target.checked }))} 
              className="form-checkbox h-5 w-5 text-teal-600" 
            />
          </label>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save User & Role Settings
        </button>
      </div>

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
            <h3 className="text-xl font-bold mb-4">Add New User</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input type="text" name="name" value={newUser.name} onChange={handleUserInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" name="email" value={newUser.email} onChange={handleUserInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select name="role" value={newUser.role} onChange={handleUserInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                  <option value="">Select Role</option>
                  {localUserRoleManagement.roles.map(role => <option key={role.id} value={role.name}>{role.name}</option>)}
                </select>
              </div>
              {/* Password field - conceptual for frontend */}
              <div>
                <label className="block text-sm font-medium mb-1">Password (placeholder)</label>
                <input type="password" value="********" readOnly className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button onClick={() => setShowAddUserModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
              <button onClick={handleAddUser} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Add User</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-2xl shadow-xl">
            <h3 className="text-xl font-bold mb-4">Create New Role</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Role Name</label>
                <input type="text" value={newRoleName} onChange={handleRoleNameChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-2">Permissions</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-80 overflow-y-auto p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                  {modules.map(module => (
                    <div key={module} className="bg-gray-50 dark:bg-gray-900/50 p-2 rounded-md">
                      <p className="font-semibold text-sm capitalize mb-1">{module}</p>
                      <select 
                        value={newRolePermissions[module]} 
                        onChange={(e) => handlePermissionChange(module, e.target.value as Role['permissions'][keyof Role['permissions']])}
                        className="w-full p-1 text-xs border rounded dark:bg-gray-600 dark:border-gray-500"
                      >
                        {permissionLevels.map(level => <option key={level} value={level}>{level}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button onClick={() => setShowAddRoleModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
              <button onClick={handleAddRole} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Create Role</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserRoleManagement;