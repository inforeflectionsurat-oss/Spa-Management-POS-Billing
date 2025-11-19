import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { User, CalendarCheck, ClipboardList, Clock, CheckCircle, XCircle, MoreHorizontal, Plus, Edit, Save, CalendarPlus, History, UploadCloud, DoorOpen, Info, X } from 'lucide-react';
import type { Employee, EmployeeAttendance, EmployeeLeaveApplication, Appointment } from '../types';

const EmployeeSelfService: React.FC = () => {
  const { employees, updateEmployee, markEmployeeAttendance, applyEmployeeLeave, settings, appointments, updateAppointment, services, customers } = useAppContext();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [newLeaveApplication, setNewLeaveApplication] = useState<Omit<EmployeeLeaveApplication, 'id' | 'status'>>({
    type: 'Casual',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: '',
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editableEmployee, setEditableEmployee] = useState<Employee | null>(null);

  const [showAppointmentDetailsModal, setShowAppointmentDetailsModal] = useState(false);
  const [currentViewingAppointment, setCurrentViewingAppointment] = useState<Appointment | null>(null);

  const { defaultCurrencySymbol } = settings.generalApp;

  const selectedEmployee = useMemo(() => {
    return employees.find(emp => emp.id === selectedEmployeeId);
  }, [employees, selectedEmployeeId]);

  useEffect(() => {
    if (selectedEmployee && isEditingProfile) {
      setEditableEmployee(selectedEmployee);
    } else {
      setEditableEmployee(null);
    }
  }, [selectedEmployee, isEditingProfile]);

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = useMemo(() => {
    return selectedEmployee?.attendanceRecords.find(rec => rec.date === today);
  }, [selectedEmployee, today]);

  const handleSelectEmployee = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedEmployeeId(e.target.value);
    setIsEditingProfile(false); // Reset editing state on employee change
    setShowAppointmentDetailsModal(false); // Close any open appointment modals
  }, []);

  const handleCheckIn = useCallback(() => {
    if (selectedEmployeeId) {
      const now = new Date();
      const checkInTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      markEmployeeAttendance(selectedEmployeeId, 'Present', checkInTime);
      alert(`Checked in at ${checkInTime}`);
    }
  }, [selectedEmployeeId, markEmployeeAttendance]);

  const handleCheckOut = useCallback(() => {
    if (selectedEmployeeId && todayAttendance?.checkInTime) {
      const now = new Date();
      const checkOutTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      markEmployeeAttendance(selectedEmployeeId, 'Present', todayAttendance.checkInTime, checkOutTime);
      alert(`Checked out at ${checkOutTime}`);
    } else {
      alert('Please check in first before checking out.');
    }
  }, [selectedEmployeeId, todayAttendance?.checkInTime, markEmployeeAttendance]);

  const handleLeaveInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewLeaveApplication(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleApplyLeave = useCallback(() => {
    if (!selectedEmployeeId || !newLeaveApplication.startDate || !newLeaveApplication.endDate || !newLeaveApplication.reason) {
      alert('Please fill all leave application fields.');
      return;
    }
    applyEmployeeLeave(selectedEmployeeId, newLeaveApplication);
    alert('Leave application submitted successfully!');
    setShowLeaveModal(false);
    setNewLeaveApplication({
      type: 'Casual',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      reason: '',
    });
  }, [selectedEmployeeId, newLeaveApplication, applyEmployeeLeave]);

  const handleProfileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    // Fix: Conditionally destructure `checked` property
    const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;

    if (editableEmployee) {
      setEditableEmployee(prev => ({
        ...prev!,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }
  }, [editableEmployee]);

  const handleProfilePhotoUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditableEmployee(prev => ({ ...prev!, profilePhoto: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const handleSaveProfile = useCallback(() => {
    if (editableEmployee) {
      updateEmployee(editableEmployee);
      setIsEditingProfile(false);
      alert('Profile updated successfully!');
    }
  }, [editableEmployee, updateEmployee]);

  const employeeAppointments = useMemo(() => {
    if (!selectedEmployeeId) return [];
    const filtered = appointments.filter(apt => apt.employeeId === selectedEmployeeId);
    return filtered.sort((a, b) => {
        const dateComparison = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (dateComparison !== 0) return dateComparison;
        return a.time.localeCompare(b.time);
    });
  }, [appointments, selectedEmployeeId]);

  const handleOpenAppointmentDetails = useCallback((apt: Appointment) => {
    setCurrentViewingAppointment(apt);
    setShowAppointmentDetailsModal(true);
  }, []);

  const handleCloseAppointmentDetails = useCallback(() => {
    setShowAppointmentDetailsModal(false);
    setCurrentViewingAppointment(null);
  }, []);

  const handleUpdateAppointmentNotes = useCallback(() => {
    if (currentViewingAppointment) {
      updateAppointment(currentViewingAppointment);
      alert('Appointment notes updated!');
      handleCloseAppointmentDetails();
    }
  }, [currentViewingAppointment, updateAppointment, handleCloseAppointmentDetails]);

  const getServiceDuration = useCallback((serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service?.defaultDurationMinutes || settings.generalApp.appointmentDefaultDurationMinutes;
  }, [services, settings.generalApp.appointmentDefaultDurationMinutes]);


  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Employee Self-Service Portal</h2>

      <Card title="Select Your Profile" icon={<span title="Select Profile"><User size={20} /></span>}>
        <select
          value={selectedEmployeeId || ''}
          onChange={handleSelectEmployee}
          className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
          aria-label="Select Employee Profile"
        >
          <option value="">-- Select Employee --</option>
          {employees.map(emp => (
            <option key={emp.id} value={emp.id}>{emp.name}</option>
          ))}
        </select>
        {!selectedEmployee && selectedEmployeeId && (
            <p className="mt-2 text-red-500">Employee not found. Please select a valid profile.</p>
        )}
      </Card>

      {selectedEmployee && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Today's Attendance" icon={<span title="Today's Attendance"><CalendarCheck size={20} /></span>}>
              <p className="text-lg font-semibold mb-3">{new Date().toLocaleDateString()}</p>
              {todayAttendance ? (
                <div className="space-y-2">
                  <p className="flex items-center">
                    Status: <span className={`ml-2 font-bold ${todayAttendance.status === 'Present' ? 'text-green-600' : 'text-yellow-600'}`}>{todayAttendance.status}</span>
                  </p>
                  {todayAttendance.checkInTime && <p>Check-in: {todayAttendance.checkInTime}</p>}
                  {todayAttendance.checkOutTime && <p>Check-out: {todayAttendance.checkOutTime}</p>}
                  {!todayAttendance.checkOutTime && todayAttendance.checkInTime && (
                    <button onClick={handleCheckOut} className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center space-x-2">
                      <span title="Check Out"><Clock size={20} /></span><span>Check Out</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-gray-500">No attendance recorded for today.</p>
                  <button onClick={handleCheckIn} className="mt-4 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2">
                    <span title="Check In"><Clock size={20} /></span><span>Check In</span>
                  </button>
                </div>
              )}
            </Card>

            <Card title="My Profile" icon={<span title="My Profile"><User size={20} /></span>}>
              {!isEditingProfile ? (
                <div className="space-y-3">
                    {selectedEmployee.profilePhoto && (
                        <div className="flex justify-center mb-4">
                            <img src={selectedEmployee.profilePhoto} alt="Profile" className="w-24 h-24 rounded-full object-cover border-2 border-teal-500" />
                        </div>
                    )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md font-medium">{selectedEmployee.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{selectedEmployee.phone}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{selectedEmployee.email}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Gender</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{selectedEmployee.gender || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{selectedEmployee.address || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Designation</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md capitalize">{selectedEmployee.designation}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Employment Type</label>
                    <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md capitalize">{selectedEmployee.employmentType}</p>
                  </div>
                  {selectedEmployee.employmentType === 'commission' ? (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Commission Rate</label>
                        <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{(selectedEmployee.commissionRate ?? 0) * 100}%</p>
                    </div>
                  ) : (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Monthly Salary</label>
                        <p className="mt-1 p-2 bg-gray-50 dark:bg-gray-700 rounded-md">{defaultCurrencySymbol}{selectedEmployee.salary?.toFixed(2)}</p>
                    </div>
                  )}

                  <button onClick={() => setIsEditingProfile(true)} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2">
                    <span title="Edit Profile"><Edit size={20} /></span><span>Edit Profile</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                    {editableEmployee?.profilePhoto && (
                        <div className="flex justify-center mb-4">
                            <img src={editableEmployee.profilePhoto} alt="Profile Preview" className="w-24 h-24 rounded-full object-cover border-2 border-teal-500" />
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium mb-1">Profile Photo (Optional)</label>
                        <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                            {editableEmployee?.profilePhoto ? (
                                <p className="text-xs text-center text-gray-500 dark:text-gray-400">Click to change photo</p>
                            ) : (
                                <div className="flex flex-col items-center justify-center pt-2 pb-3">
                                    <span title="Upload Profile Photo"><UploadCloud className="w-6 h-6 mb-1 text-gray-500 dark:text-gray-400"/></span>
                                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Image</p>
                                </div>
                            )}
                            <input type="file" accept="image/*" onChange={handleProfilePhotoUpload} className="hidden" />
                        </label>
                    </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                    <input type="text" name="name" value={editableEmployee?.name || ''} onChange={handleProfileInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                    <input type="tel" name="phone" value={editableEmployee?.phone || ''} onChange={handleProfileInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                    <input type="email" name="email" value={editableEmployee?.email || ''} onChange={handleProfileInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Gender</label>
                    <select 
                        name="gender" 
                        value={editableEmployee?.gender || ''} 
                        onChange={handleProfileInputChange} 
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                    >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                    <textarea name="address" value={editableEmployee?.address || ''} onChange={handleProfileInputChange} rows={2} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Designation</label>
                    <input type="text" name="designation" value={editableEmployee?.designation || ''} onChange={handleProfileInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  {/* Employment type should not be editable by employee */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Employment Type</label>
                    <p className="mt-1 p-2 bg-gray-200 dark:bg-gray-700 rounded-md capitalize cursor-not-allowed">{selectedEmployee.employmentType}</p>
                  </div>
                  {selectedEmployee.employmentType === 'commission' ? (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Commission Rate</label>
                        <p className="mt-1 p-2 bg-gray-200 dark:bg-gray-700 rounded-md cursor-not-allowed">{(selectedEmployee.commissionRate ?? 0) * 100}%</p>
                    </div>
                  ) : (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Monthly Salary</label>
                        <p className="mt-1 p-2 bg-gray-200 dark:bg-gray-700 rounded-md cursor-not-allowed">{defaultCurrencySymbol}{selectedEmployee.salary?.toFixed(2)}</p>
                    </div>
                  )}

                  <div className="flex justify-end space-x-2 mt-4">
                    <button onClick={() => setIsEditingProfile(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                    <button onClick={handleSaveProfile} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2">
                      <span title="Save Changes"><Save size={20} /></span><span>Save Changes</span>
                    </button>
                  </div>
                </div>
              )}
            </Card>
          </div>

          <Card title="My Appointments" icon={<span title="My Appointments"><CalendarCheck size={20} /></span>}>
            <div className="overflow-x-auto max-h-80">
                <table className="min-w-full text-left text-sm">
                    <thead className="border-b dark:border-gray-600 sticky top-0 bg-white dark:bg-gray-800">
                        <tr>
                            <th className="p-2">Date & Time</th>
                            <th className="p-2">Service</th>
                            <th className="p-2">Customer</th>
                            <th className="p-2">Room</th>
                            <th className="p-2">Status</th>
                            <th className="p-2 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {employeeAppointments.length > 0 ? (
                            employeeAppointments.map(apt => {
                                // Fix: Correct variable assignments
                                const service = services.find(s => s.id === apt.serviceId);
                                const customer = customers.find(c => c.id === apt.customerId);
                                const isPast = new Date(`${apt.date}T${apt.time}`) < new Date();
                                const statusColorClass = {
                                    'Scheduled': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
                                    'Confirmed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
                                    'Completed': 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                                    'Cancelled': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
                                    'No-Show': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
                                    'Blocked': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
                                }[apt.status];
                                return (
                                    <tr key={apt.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-2">{new Date(apt.date).toLocaleDateString()} @ {apt.time}</td>
                                        <td className="p-2">{service?.name || 'N/A'}</td>
                                        <td className="p-2">{customer?.name || 'N/A'}</td>
                                        <td className="p-2">{apt.room || 'N/A'}</td>
                                        <td className="p-2">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColorClass}`}>
                                                {apt.status}
                                            </span>
                                        </td>
                                        <td className="p-2 text-center">
                                            {apt.status !== 'Blocked' && ( // Blocked slots aren't editable here
                                                <button 
                                                    onClick={() => handleOpenAppointmentDetails(apt)} 
                                                    className="text-blue-500 hover:text-blue-700"
                                                    title="View Details"
                                                >
                                                    <span title="View Details"><Info size={20} /></span>
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr><td colSpan={6} className="p-4 text-center text-gray-500">No appointments assigned.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Leave Management" icon={<span title="Leave Management"><ClipboardList size={20} /></span>}>
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-700 dark:text-gray-300">Leave Balance</h4>
                <div className="flex justify-around bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  {Object.entries(selectedEmployee.leaveBalance).map(([type, balance]) => (
                    <div key={type} className="text-center">
                      <p className="text-xl font-bold text-teal-600">{balance}</p>
                      <p className="text-sm capitalize text-gray-500">{type} Leave</p>
                    </div>
                  ))}
                </div>
                <button onClick={() => setShowLeaveModal(true)} className="mt-4 w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 flex items-center justify-center space-x-2">
                  <span title="Apply for Leave"><CalendarPlus size={20} /></span><span>Apply for Leave</span>
                </button>

                <h4 className="font-semibold text-gray-700 dark:text-gray-300 mt-6">My Leave Applications</h4>
                <div className="overflow-x-auto max-h-40">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b dark:border-gray-600 sticky top-0 bg-white dark:bg-gray-800">
                      <tr>
                        <th className="p-2">Type</th>
                        <th className="p-2">Dates</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedEmployee.leaveApplications.length > 0 ? (
                        selectedEmployee.leaveApplications.sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()).map(leave => (
                          <tr key={leave.id} className="border-b dark:border-gray-700">
                            <td className="p-2 capitalize">{leave.type}</td>
                            <td className="p-2">{new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</td>
                            <td className="p-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                leave.status === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                leave.status === 'Rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                              }`}>
                                {leave.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={3} className="p-4 text-center text-gray-500">No leave applications found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>

            <Card title="Attendance History" icon={<span title="Attendance History"><History size={20} /></span>}>
              <div className="overflow-x-auto max-h-80">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b dark:border-gray-600 sticky top-0 bg-white dark:bg-gray-800">
                    <tr>
                      <th className="p-2">Date</th>
                      <th className="p-2">Status</th>
                      <th className="p-2">Check-in</th>
                      <th className="p-2">Check-out</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEmployee.attendanceRecords.length > 0 ? (
                      selectedEmployee.attendanceRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((record, index) => (
                        <tr key={index} className="border-b dark:border-gray-700">
                          <td className="p-2">{new Date(record.date).toLocaleDateString()}</td>
                          <td className="p-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              record.status === 'Present' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                              record.status === 'Late' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                              'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="p-2">{record.checkInTime || 'N/A'}</td>
                          <td className="p-2">{record.checkOutTime || 'N/A'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="p-4 text-center text-gray-500">No attendance records found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card title="Reports & Payslips (Conceptual)" icon={<span title="Reports & Payslips"><MoreHorizontal size={20} /></span>}>
            <p className="text-gray-600 dark:text-gray-400">
              This section would provide access to your personal reports, commission statements, and payslips.
              Currently, this functionality is under development and requires backend integration.
            </p>
            <div className="mt-4 space-y-2">
              <button className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg cursor-not-allowed opacity-70">
                View Payslips
              </button>
              <button className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg cursor-not-allowed opacity-70">
                Download Commission Reports
              </button>
            </div>
          </Card>
        </>
      )}

      {showLeaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
            <h3 className="text-xl font-bold mb-4">Apply for Leave</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Leave Type</label>
                <select name="type" value={newLeaveApplication.type} onChange={handleLeaveInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                  <option value="Casual">Casual Leave</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Annual">Annual Leave</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <input type="date" name="startDate" value={newLeaveApplication.startDate} onChange={handleLeaveInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">End Date</label>
                <input type="date" name="endDate" value={newLeaveApplication.endDate} onChange={handleLeaveInputChange} min={newLeaveApplication.startDate} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Reason</label>
                <textarea name="reason" value={newLeaveApplication.reason} onChange={handleLeaveInputChange} rows={4} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button onClick={() => setShowLeaveModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
              <button onClick={handleApplyLeave} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Submit Application</button>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Details Modal for Employee */}
      {showAppointmentDetailsModal && currentViewingAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
                <div className="flex justify-between items-center mb-4 border-b pb-3 dark:border-gray-700">
                    <h3 className="text-xl font-bold">Appointment Details</h3>
                    <button onClick={handleCloseAppointmentDetails} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
                        <X size={24} />
                    </button>
                </div>
                <div className="space-y-3">
                    {/* Fix: Correct variable assignments and usage */}
                    <p><span className="font-medium">Customer:</span> {customers.find(c => c.id === currentViewingAppointment.customerId)?.name || 'N/A'}</p>
                    <p><span className="font-medium">Service:</span> {services.find(s => s.id === currentViewingAppointment.serviceId)?.name || 'N/A'}</p>
                    <p><span className="font-medium">Date:</span> {new Date(currentViewingAppointment.date).toLocaleDateString()}</p>
                    <p><span className="font-medium">Time:</span> {currentViewingAppointment.time}</p>
                    <p><span className="font-medium">Room:</span> {settings.generalApp.rooms.find(r => r.id === currentViewingAppointment.room)?.name || 'N/A'}</p>
                    <p><span className="font-medium">Status:</span> 
                        <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${
                            {
                                'Scheduled': 'bg-blue-100 text-blue-800 dark:bg-blue-900',
                                'Confirmed': 'bg-green-100 text-green-800 dark:bg-green-900',
                                'Completed': 'bg-gray-200 text-gray-800 dark:bg-gray-700',
                                'Cancelled': 'bg-red-100 text-red-800 dark:bg-red-900',
                                'No-Show': 'bg-orange-100 text-orange-800 dark:bg-orange-900',
                                'Blocked': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900',
                            }[currentViewingAppointment.status]
                        }`}>
                            {currentViewingAppointment.status}
                        </span>
                    </p>
                    {(selectedEmployee?.designation === 'Therapist' || selectedEmployee?.designation === 'Manager') && 
                     (currentViewingAppointment.status === 'Completed' || new Date(`${currentViewingAppointment.date}T${currentViewingAppointment.time}`) < new Date()) && (
                        <>
                            <div>
                                <label className="block text-sm font-medium mb-1">Therapist Notes</label>
                                <textarea
                                    value={currentViewingAppointment.therapistNotes || ''}
                                    onChange={(e) => setCurrentViewingAppointment(prev => prev ? { ...prev, therapistNotes: e.target.value } : null)}
                                    rows={3}
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                    disabled={currentViewingAppointment.status === 'Cancelled' || currentViewingAppointment.status === 'Blocked'}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Aftercare Instructions</label>
                                <textarea
                                    value={currentViewingAppointment.aftercareInstructions || ''}
                                    onChange={(e) => setCurrentViewingAppointment(prev => prev ? { ...prev, aftercareInstructions: e.target.value } : null)}
                                    rows={3}
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                    disabled={currentViewingAppointment.status === 'Cancelled' || currentViewingAppointment.status === 'Blocked'}
                                />
                            </div>
                        </>
                    )}
                </div>
                <div className="mt-6 flex justify-end space-x-4">
                    <button onClick={handleCloseAppointmentDetails} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Close</button>
                    {(selectedEmployee?.designation === 'Therapist' || selectedEmployee?.designation === 'Manager') && 
                     (currentViewingAppointment.status === 'Completed' || new Date(`${currentViewingAppointment.date}T${currentViewingAppointment.time}`) < new Date()) && 
                     (currentViewingAppointment.status !== 'Cancelled' && currentViewingAppointment.status !== 'Blocked') && (
                        <button onClick={handleUpdateAppointmentNotes} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Save Notes</button>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeSelfService;