import React, { useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { Employee } from '../types';
import Card from '../components/Card';
import { UploadCloud } from 'lucide-react'; // Import for profile photo upload

const Employees: React.FC = () => {
    const { employees, setEmployees, settings } = useAppContext();
    const [showModal, setShowModal] = useState(false);
    const [newEmployee, setNewEmployee] = useState<Omit<Employee, 'id' | 'attendanceRecords' | 'leaveBalance' | 'leaveApplications'>>({
        name: '',
        phone: '',
        email: '', // New field
        gender: '', // New field
        address: '', // New field
        designation: '', // New field
        profilePhoto: null, // New field
        employmentType: 'commission',
        commissionRate: 0.1,
    });

    const { defaultCurrencySymbol } = settings.generalApp;

    const handleAddEmployee = () => {
        if (!newEmployee.name || !newEmployee.phone || !newEmployee.email || !newEmployee.designation || !newEmployee.gender) {
            alert('Please fill in all basic employee details.');
            return;
        }
        if (newEmployee.employmentType === 'commission' && (typeof newEmployee.commissionRate !== 'number' || newEmployee.commissionRate < 0 || newEmployee.commissionRate > 1)) {
            alert('Please enter a valid commission rate between 0% and 100%.');
            return;
        }
        if (newEmployee.employmentType === 'salaried' && (typeof newEmployee.salary !== 'number' || newEmployee.salary <= 0)) {
            alert('Please enter a valid positive salary.');
            return;
        }

        const employeeToAdd: Employee = {
            id: `EMP-${Date.now()}`,
            name: newEmployee.name,
            phone: newEmployee.phone,
            email: newEmployee.email,
            gender: newEmployee.gender,
            address: newEmployee.address,
            designation: newEmployee.designation,
            profilePhoto: newEmployee.profilePhoto,
            employmentType: newEmployee.employmentType,
            commissionRate: newEmployee.employmentType === 'commission' ? newEmployee.commissionRate : undefined,
            salary: newEmployee.employmentType === 'salaried' ? newEmployee.salary : undefined,
            attendanceRecords: [],
            leaveBalance: { 'sick': 10, 'casual': 15, 'annual': 20 },
            leaveApplications: []
        };
        
        setEmployees(prev => [...prev, employeeToAdd]);
        setShowModal(false);
        setNewEmployee({ // Reset form
            name: '', phone: '', email: '', gender: '', address: '', designation: '', profilePhoto: null, employmentType: 'commission', commissionRate: 0.1
        });
    };

    const handleProfilePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setNewEmployee(prev => ({ ...prev, profilePhoto: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Employee Management</h2>
                <button onClick={() => setShowModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700">
                    Add Employee
                </button>
            </div>
            <Card title="All Employees">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b dark:border-gray-600">
                            <tr>
                                <th className="p-2">Name</th>
                                <th className="p-2">Phone</th>
                                <th className="p-2">Email</th>
                                <th className="p-2">Designation</th>
                                <th className="p-2">Type</th>
                                <th className="p-2">Rate / Salary</th>
                            </tr>
                        </thead>
                        <tbody>
                            {employees.map(emp => (
                                <tr key={emp.id} className="border-b dark:border-gray-700">
                                    <td className="p-2 flex items-center">
                                        {emp.profilePhoto && <img src={emp.profilePhoto} alt={emp.name} className="w-8 h-8 rounded-full mr-2 object-cover" />}
                                        {emp.name}
                                    </td>
                                    <td className="p-2">{emp.phone}</td>
                                    <td className="p-2">{emp.email}</td>
                                    <td className="p-2">{emp.designation}</td>
                                    <td className="p-2 capitalize">{emp.employmentType}</td>
                                    <td className="p-2">
                                        {emp.employmentType === 'commission'
                                            ? `${(emp.commissionRate ?? 0) * 100}%`
                                            : `${defaultCurrencySymbol}${emp.salary?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                        }
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Add New Employee</h3>
                        <div className="space-y-4">
                            {/* Basic Details */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Full Name</label>
                                <input type="text" placeholder="Full Name" value={newEmployee.name} onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Phone Number</label>
                                <input type="tel" placeholder="e.g., 555-123-4567" value={newEmployee.phone} onChange={(e) => setNewEmployee({ ...newEmployee, phone: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Email ID</label>
                                <input type="email" placeholder="email@example.com" value={newEmployee.email} onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Gender</label>
                                <select 
                                    value={newEmployee.gender} 
                                    onChange={(e) => setNewEmployee({ ...newEmployee, gender: e.target.value as Employee['gender'] })} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Address</label>
                                <input type="text" placeholder="123 Wellness St, City, State" value={newEmployee.address} onChange={(e) => setNewEmployee({ ...newEmployee, address: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Designation</label>
                                <input type="text" placeholder="e.g., Therapist, Manager" value={newEmployee.designation} onChange={(e) => setNewEmployee({ ...newEmployee, designation: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            
                            {/* Profile Photo Upload */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Profile Photo (Optional)</label>
                                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                                    {newEmployee.profilePhoto ? (
                                        <img src={newEmployee.profilePhoto} alt="Profile Preview" className="h-full object-contain p-2"/>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center pt-2 pb-3">
                                            <UploadCloud className="w-6 h-6 mb-1 text-gray-500 dark:text-gray-400"/>
                                            <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Image</p>
                                        </div>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleProfilePhotoUpload} className="hidden" />
                                </label>
                            </div>

                            {/* Employment Details */}
                            <div>
                                <label className="block text-sm font-medium mb-1">Employment Type</label>
                                <select 
                                    value={newEmployee.employmentType} 
                                    onChange={(e) => setNewEmployee({ ...newEmployee, employmentType: e.target.value as 'commission' | 'salaried' })} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="commission">Commission</option>
                                    <option value="salaried">Salaried</option>
                                </select>
                            </div>

                            {newEmployee.employmentType === 'commission' ? (
                                <div>
                                    <label className="block text-sm font-medium mb-1">Commission Rate (%)</label>
                                    <input type="number" placeholder="e.g., 15" value={(newEmployee.commissionRate ?? 0) * 100} onChange={(e) => setNewEmployee({ ...newEmployee, commissionRate: (parseFloat(e.target.value) || 0) / 100 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-medium mb-1">Monthly Salary ({defaultCurrencySymbol})</label>
                                    <input type="number" placeholder="e.g., 3500" value={newEmployee.salary || ''} onChange={(e) => setNewEmployee({ ...newEmployee, salary: parseFloat(e.target.value) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                            )}
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={handleAddEmployee} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Save</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Employees;