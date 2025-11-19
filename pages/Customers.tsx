import React, { useState, useMemo, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { Customer, Invoice, Appointment } from '../types';
import Card from '../components/Card';
import { Plus, Edit, User, Mail, Phone, Calendar, ClipboardList, Stethoscope, Image, Info, Award, FileText, CheckCircle, UploadCloud, X, CalendarCheck } from 'lucide-react';

interface CustomerFormState extends Omit<Customer, 'id' | 'loyaltyPoints' | 'membershipId' | 'membershipExpiry' | 'membershipNumber' | 'isMember'> {
    isMember: boolean;
}

const initialFormState: CustomerFormState = {
    name: '',
    phone: '',
    email: '',
    dob: null,
    gender: '',
    notes: '',
    medicalHistory: '',
    photos: [],
    referralSource: '',
    isMember: false,
};

const Customers: React.FC = () => {
    const { customers, setCustomers, memberships, invoices, appointments, updateCustomer, addCustomer } = useAppContext();
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);
    const [customerFormData, setCustomerFormData] = useState<CustomerFormState>(initialFormState);

    const handleOpenAddModal = () => {
        setCustomerFormData(initialFormState);
        setShowAddModal(true);
    };

    const handleAddCustomer = () => {
        if (!customerFormData.name || !customerFormData.phone || !customerFormData.email) {
            alert('Name, Phone, and Email are required.');
            return;
        }
        addCustomer(customerFormData);
        setShowAddModal(false);
        setCustomerFormData(initialFormState);
    };

    const handleOpenEditModal = (customer: Customer) => {
        setCurrentCustomer(customer);
        setCustomerFormData({
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            dob: customer.dob,
            gender: customer.gender,
            notes: customer.notes,
            medicalHistory: customer.medicalHistory,
            photos: customer.photos,
            referralSource: customer.referralSource,
            isMember: customer.isMember,
        });
        setShowEditModal(true);
    };

    const handleUpdateCustomer = () => {
        if (!currentCustomer || !customerFormData.name || !customerFormData.phone || !customerFormData.email) {
            alert('Name, Phone, and Email are required.');
            return;
        }
        const updatedCustomer: Customer = {
            ...currentCustomer,
            ...customerFormData,
            isMember: customerFormData.isMember, // Ensure isMember is passed correctly
        };
        updateCustomer(updatedCustomer);
        setShowEditModal(false);
        setCurrentCustomer(null);
        setCustomerFormData(initialFormState);
    };

    const handleOpenProfileModal = (customer: Customer) => {
        setCurrentCustomer(customer);
        setShowProfileModal(true);
    };

    const handleCloseProfileModal = () => {
        setShowProfileModal(false);
        setCurrentCustomer(null);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        // Fix: Conditionally destructure `checked` property
        const checked = type === 'checkbox' ? (e.target as HTMLInputElement).checked : undefined;

        setCustomerFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setCustomerFormData(prev => ({ ...prev, photos: [...(prev.photos || []), reader.result as string] }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemovePhoto = (photoToRemove: string) => {
        setCustomerFormData(prev => ({
            ...prev,
            photos: prev.photos.filter(photo => photo !== photoToRemove)
        }));
    };

    const customerInvoices = useMemo(() => {
        if (!currentCustomer) return [];
        return invoices.filter(inv => inv.customerId === currentCustomer.id);
    }, [currentCustomer, invoices]);

    const customerAppointments = useMemo(() => {
        if (!currentCustomer) return [];
        return appointments.filter(apt => apt.customerId === currentCustomer.id);
    }, [currentCustomer, appointments]);


    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Customer Management</h2>
                <button onClick={handleOpenAddModal} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700">
                    Add Customer
                </button>
            </div>
            <Card title="All Customers">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b dark:border-gray-600">
                            <tr>
                                <th className="p-2">Name</th>
                                <th className="p-2">Phone</th>
                                <th className="p-2">Email</th>
                                <th className="p-2">Membership Plan</th>
                                <th className="p-2">Loyalty Points</th>
                                <th className="p-2 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.map(customer => {
                                const membership = customer.membershipId ? memberships.find(m => m.id === customer.membershipId) : null;
                                return (
                                    <tr key={customer.id} className="border-b dark:border-gray-700">
                                        <td className="p-2">{customer.name}</td>
                                        <td className="p-2">{customer.phone}</td>
                                        <td className="p-2">{customer.email}</td>
                                        <td className="p-2">
                                            {membership ? (
                                              <div className="flex flex-col">
                                                <span className="font-semibold text-teal-600 dark:text-teal-400">{membership.name}</span>
                                                {customer.membershipExpiry && <span className="text-xs text-gray-500">Expires: {new Date(customer.membershipExpiry).toLocaleDateString()}</span>}
                                              </div>
                                            ) : (
                                              <span>{customer.isMember ? 'Legacy Member' : 'No'}</span>
                                            )}
                                        </td>
                                        <td className="p-2">{customer.loyaltyPoints}</td>
                                        <td className="p-2 text-center">
                                            <div className="flex justify-center space-x-2">
                                                <button onClick={() => handleOpenProfileModal(customer)} className="text-blue-500 hover:text-blue-700" title="View Profile">
                                                    <span title="View Profile"><Info size={20} /></span>
                                                </button>
                                                <button onClick={() => handleOpenEditModal(customer)} className="text-teal-600 hover:text-teal-800" title="Edit Customer">
                                                    <span title="Edit Customer"><Edit size={20} /></span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Add Customer Modal */}
            {(showAddModal || showEditModal) && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 overflow-y-auto p-4">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-2xl shadow-xl my-8">
                        <h3 className="text-xl font-bold mb-4">{showAddModal ? 'Add New Customer' : 'Edit Customer'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Full Name</label>
                                <input type="text" name="name" placeholder="Full Name" value={customerFormData.name} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Phone Number</label>
                                <input type="tel" name="phone" placeholder="Phone Number" value={customerFormData.phone} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Email ID</label>
                                <input type="email" name="email" placeholder="email@example.com" value={customerFormData.email} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Date of Birth</label>
                                <input type="date" name="dob" value={customerFormData.dob || ''} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Gender</label>
                                <select name="gender" value={customerFormData.gender} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Referral Source</label>
                                <input type="text" name="referralSource" placeholder="e.g., Friend, Google, Social Media" value={customerFormData.referralSource} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1">Notes</label>
                                <textarea name="notes" placeholder="Any special notes about the customer..." value={customerFormData.notes} onChange={handleInputChange} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1">Medical History / Concerns</label>
                                <textarea name="medicalHistory" placeholder="Allergies, chronic conditions, areas to avoid..." value={customerFormData.medicalHistory} onChange={handleInputChange} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1">Customer Photos (Optional)</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
                                    {customerFormData.photos.map((photo, index) => (
                                        <div key={index} className="relative w-full h-24 rounded-md overflow-hidden border dark:border-gray-600">
                                            <img src={photo} alt={`Customer Photo ${index + 1}`} className="w-full h-full object-cover" />
                                            <button onClick={() => handleRemovePhoto(photo)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 leading-none text-xs" title="Remove photo">
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                                    <UploadCloud className="w-6 h-6 mb-1 text-gray-500 dark:text-gray-400"/>
                                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Photo</p>
                                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                                </label>
                            </div>
                            <label className="flex items-center md:col-span-2">
                                <input type="checkbox" name="isMember" checked={customerFormData.isMember} onChange={handleInputChange} className="form-checkbox h-5 w-5 text-teal-600" />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">Is Regular Member?</span>
                            </label>
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={showAddModal ? () => setShowAddModal(false) : () => setShowEditModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={showAddModal ? handleAddCustomer : handleUpdateCustomer} className="px-4 py-2 bg-teal-600 text-white rounded-lg">
                                {showAddModal ? 'Save Customer' : 'Update Customer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Customer Profile Modal */}
            {showProfileModal && currentCustomer && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 overflow-y-auto p-4">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-3xl shadow-xl my-8">
                        <div className="flex justify-between items-center mb-4 border-b pb-3 dark:border-gray-700">
                            <h3 className="text-2xl font-bold">{currentCustomer.name}'s Profile</h3>
                            <button onClick={handleCloseProfileModal} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Personal Info */}
                            <div className="md:col-span-2 space-y-4">
                                <h4 className="font-semibold text-lg flex items-center"><User size={20} className="mr-2"/> Personal Information</h4>
                                <p><span className="font-medium">Phone:</span> {currentCustomer.phone}</p>
                                <p><span className="font-medium">Email:</span> {currentCustomer.email}</p>
                                <p><span className="font-medium">Date of Birth:</span> {currentCustomer.dob ? new Date(currentCustomer.dob).toLocaleDateString() : 'N/A'}</p>
                                <p><span className="font-medium">Gender:</span> {currentCustomer.gender || 'N/A'}</p>
                                <p><span className="font-medium">Referral Source:</span> {currentCustomer.referralSource || 'N/A'}</p>
                                <p><span className="font-medium">Loyalty Points:</span> {currentCustomer.loyaltyPoints}</p>
                                <p className="flex items-center">
                                    <span className="font-medium mr-2">Member Status:</span>
                                    {currentCustomer.isMember ? (
                                        <span className="px-3 py-1 bg-teal-100 dark:bg-teal-800 text-teal-800 dark:text-teal-200 rounded-full text-sm flex items-center"><CheckCircle size={16} className="mr-1"/> Member</span>
                                    ) : (
                                        <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded-full text-sm">Not a Member</span>
                                    )}
                                </p>
                                {currentCustomer.membershipId && memberships.find(m => m.id === currentCustomer.membershipId) && (
                                    <p><span className="font-medium">Membership Plan:</span> {memberships.find(m => m.id === currentCustomer.membershipId)?.name} (Expires: {currentCustomer.membershipExpiry ? new Date(currentCustomer.membershipExpiry).toLocaleDateString() : 'N/A'})</p>
                                )}

                                <h4 className="font-semibold text-lg flex items-center mt-6"><ClipboardList size={20} className="mr-2"/> Notes</h4>
                                <p className="bg-gray-50 dark:bg-gray-700 p-3 rounded-md text-sm">{currentCustomer.notes || 'No notes available.'}</p>
                                
                                <h4 className="font-semibold text-lg flex items-center mt-6"><Stethoscope size={20} className="mr-2"/> Medical History</h4>
                                <p className="bg-red-50 dark:bg-red-900/20 p-3 rounded-md text-sm text-red-700 dark:text-red-300">{currentCustomer.medicalHistory || 'No medical history recorded.'}</p>
                            </div>

                            {/* Photos & Actions */}
                            <div className="space-y-4">
                                <h4 className="font-semibold text-lg flex items-center"><Image size={20} className="mr-2"/> Photos</h4>
                                <div className="grid grid-cols-1 gap-2">
                                    {currentCustomer.photos.length > 0 ? (
                                        currentCustomer.photos.map((photo, index) => (
                                            <img key={index} src={photo} alt={`Customer Photo ${index + 1}`} className="w-full h-32 object-cover rounded-md" />
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No photos uploaded.</p>
                                    )}
                                </div>
                                <button onClick={() => handleOpenEditModal(currentCustomer)} className="w-full bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center justify-center space-x-2 mt-4">
                                    <Edit size={20} /><span>Edit Profile</span>
                                </button>
                                {/* Conceptual buttons */}
                                <button className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2">
                                    <Calendar size={20} /><span>Book New Appointment</span>
                                </button>
                                <button className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-2 rounded-lg cursor-not-allowed">
                                    <FileText size={20} className="mr-2 inline-block"/><span>View All Invoices</span>
                                </button>
                                <button className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-2 rounded-lg cursor-not-allowed">
                                    <CalendarCheck size={20} className="mr-2 inline-block"/><span>View All Appointments</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;