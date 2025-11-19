import React, { useState, useMemo, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { Appointment, Customer, Service } from '../types';
import Card from '../components/Card';
import { generateSmsContent } from '../services/geminiService';
import { Calendar as CalendarIcon, List, Mail, Sparkles, Plus, X, RefreshCw, Edit, Ban, CheckCircle, Clock, Info, Slash, User, CircleDotDashed } from 'lucide-react';

interface AppointmentFormState {
    customerId: string;
    serviceId: string;
    employeeId: string;
    date: string;
    time: string;
    recurrence: 'none' | 'weekly' | 'monthly';
    recurrenceEndDate: string;
    status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-Show';
    room: string;
    therapistNotes: string;
    aftercareInstructions: string;
}

const initialFormState: AppointmentFormState = {
    customerId: '',
    serviceId: '',
    employeeId: '',
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    recurrence: 'none',
    recurrenceEndDate: '',
    status: 'Scheduled',
    room: '',
    therapistNotes: '',
    aftercareInstructions: '',
};


const Appointments: React.FC = () => {
    const { appointments, setAppointments, customers, services, employees, addCustomer, settings, updateAppointment, cancelAppointment, blockTimeSlot } = useAppContext();
    const [view, setView] = useState<'calendar' | 'list'>('calendar');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false); // New state for edit modal
    const [newAppointment, setNewAppointment] = useState<AppointmentFormState>(initialFormState);
    const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null); // New state to track editing appointment

    const [showSmsModal, setShowSmsModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [smsContent, setSmsContent] = useState('');
    const [isSmsLoading, setIsSmsLoading] = useState(false);
    const [smsTone, setSmsTone] = useState('Friendly');

    const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
    // Fix: Initialize newCustomerData with all required Customer fields
    const [newCustomerData, setNewCustomerData] = useState<Omit<Customer, 'id' | 'loyaltyPoints'>>({
        name: '',
        phone: '',
        email: '', // Default email
        dob: null, // Default DOB
        gender: '', // Default gender
        notes: '', // Default notes
        medicalHistory: '', // Default medical history
        photos: [], // Default photos
        referralSource: '', // Default referral source
        isMember: false,
    });

    // State for customer search in modal
    const [customerSearch, setCustomerSearch] = useState('');

    const [showBlockSlotModal, setShowBlockSlotModal] = useState(false); // New state for block slot modal
    const [blockSlotDetails, setBlockSlotDetails] = useState({
        employeeId: '',
        roomId: '',
        date: new Date().toISOString().split('T')[0],
        startTime: '09:00',
        endTime: '18:00',
        reason: '',
    });

    const filteredCustomers = useMemo(() => {
        if (!customerSearch.trim()) return [];
        const searchLower = customerSearch.toLowerCase();
        return customers.filter(c =>
            c.name.toLowerCase().includes(searchLower) ||
            c.phone.includes(customerSearch)
        );
    }, [customerSearch, customers]);

    const handleSelectCustomer = useCallback((customer: Customer) => {
        setNewAppointment({ ...newAppointment, customerId: customer.id });
        setCustomerSearch(''); // Clear search to hide the suggestion list
    }, [newAppointment]);

    const handleClearCustomer = useCallback(() => {
        setNewAppointment({ ...newAppointment, customerId: '' });
    }, [newAppointment]);

    const handleCustomerSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setCustomerSearch(e.target.value);
    }, []);

    const getServiceDuration = useCallback((serviceId: string) => {
        const service = services.find(s => s.id === serviceId);
        return service?.defaultDurationMinutes || settings.generalApp.appointmentDefaultDurationMinutes;
    }, [services, settings.generalApp.appointmentDefaultDurationMinutes]);

    const checkAvailability = useCallback((date: string, time: string, durationMinutes: number, employeeId: string, roomId: string, excludeAppointmentId: string | null = null) => {
        const newAppointmentStart = new Date(`${date}T${time}`);
        const newAppointmentEnd = new Date(newAppointmentStart.getTime() + durationMinutes * 60 * 1000);

        return !appointments.some(apt => {
            if (apt.id === excludeAppointmentId) return false; // Exclude current appointment when editing

            const existingAppointmentStart = new Date(`${apt.date}T${apt.time}`);
            const existingService = services.find(s => s.id === apt.serviceId);
            const existingDuration = existingService?.defaultDurationMinutes || settings.generalApp.appointmentDefaultDurationMinutes;
            const existingAppointmentEnd = new Date(existingAppointmentStart.getTime() + existingDuration * 60 * 1000);

            const isEmployeeConflict = apt.employeeId === employeeId &&
                ((newAppointmentStart < existingAppointmentEnd && newAppointmentEnd > existingAppointmentStart));
            
            const isRoomConflict = apt.room === roomId && apt.room !== null && apt.room !== 'N/A' &&
                ((newAppointmentStart < existingAppointmentEnd && newAppointmentEnd > existingAppointmentStart));

            return isEmployeeConflict || isRoomConflict;
        });
    }, [appointments, services, settings.generalApp.appointmentDefaultDurationMinutes]);

    const handleAddAppointment = useCallback(() => {
        if (!newAppointment.customerId || !newAppointment.serviceId || !newAppointment.employeeId || !newAppointment.room) {
            alert('Please fill all required fields: Customer, Service, Employee, and Room.');
            return;
        }

        const duration = getServiceDuration(newAppointment.serviceId);
        if (!checkAvailability(newAppointment.date, newAppointment.time, duration, newAppointment.employeeId, newAppointment.room)) {
            alert('The selected employee or room is not available at this time.');
            return;
        }
    
        if (newAppointment.recurrence !== 'none') {
            if (!newAppointment.recurrenceEndDate) {
                alert('Please select an end date for the recurring appointment.');
                return;
            }
    
            const startDate = new Date(`${newAppointment.date}T${newAppointment.time}`);
            const endDate = new Date(`${newAppointment.recurrenceEndDate}T${newAppointment.time}`);
    
            if (startDate > endDate) {
                alert('End date cannot be before the start date.');
                return;
            }
    
            const appointmentsToAdd: Appointment[] = [];
            let currentDate = new Date(startDate);
            const recurrenceId = `RECUR-${Date.now()}`;
            const maxOccurrences = 53; // Limit to roughly 1 year of weekly appointments
    
            while (currentDate <= endDate && appointmentsToAdd.length < maxOccurrences) {
                // Re-check availability for each recurring appointment
                if (!checkAvailability(currentDate.toISOString().split('T')[0], newAppointment.time, duration, newAppointment.employeeId, newAppointment.room)) {
                    alert(`Cannot add all recurring appointments due to a conflict on ${currentDate.toLocaleDateString()}. Some appointments may be skipped.`);
                    break; // Stop adding if a conflict is found
                }

                appointmentsToAdd.push({
                    id: `APT-${Date.now()}-${appointmentsToAdd.length}`,
                    customerId: newAppointment.customerId,
                    serviceId: newAppointment.serviceId,
                    employeeId: newAppointment.employeeId,
                    date: currentDate.toISOString().split('T')[0],
                    time: newAppointment.time,
                    recurrenceId: recurrenceId,
                    status: newAppointment.status,
                    room: newAppointment.room,
                    therapistNotes: null,
                    aftercareInstructions: null,
                });
    
                if (newAppointment.recurrence === 'weekly') {
                    currentDate.setDate(currentDate.getDate() + 7);
                } else if (newAppointment.recurrence === 'monthly') {
                    currentDate.setMonth(currentDate.getMonth() + 1);
                }
            }
            
            if (appointmentsToAdd.length >= maxOccurrences) {
                alert(`Recurring appointments are limited to ${maxOccurrences} occurrences to ensure system performance.`);
            }
    
            setAppointments(prev => [...prev, ...appointmentsToAdd]);
        } else {
            // Single appointment logic
            const singleAppointment: Omit<Appointment, 'id'> = {
                customerId: newAppointment.customerId,
                serviceId: newAppointment.serviceId,
                employeeId: newAppointment.employeeId,
                date: newAppointment.date,
                time: newAppointment.time,
                status: newAppointment.status,
                room: newAppointment.room,
                therapistNotes: null,
                aftercareInstructions: null,
            };
            setAppointments(prev => [...prev, { ...singleAppointment, id: `APT-${Date.now()}` }]);
        }
    
        setShowAddModal(false);
        setNewAppointment(initialFormState); // Reset form
    }, [newAppointment, setAppointments, getServiceDuration, checkAvailability]);

    const handleUpdateAppointment = useCallback(() => {
        if (!editingAppointmentId || !selectedAppointment) return;

        const duration = getServiceDuration(selectedAppointment.serviceId);
        if (!checkAvailability(selectedAppointment.date, selectedAppointment.time, duration, selectedAppointment.employeeId, selectedAppointment.room, editingAppointmentId)) {
            alert('The selected employee or room is not available at this time.');
            return;
        }

        updateAppointment(selectedAppointment);
        setShowEditModal(false);
        setEditingAppointmentId(null);
        setSelectedAppointment(null);
        alert('Appointment updated successfully!');
    }, [editingAppointmentId, selectedAppointment, updateAppointment, getServiceDuration, checkAvailability]);

    const handleChangeAppointmentStatus = useCallback((id: string, newStatus: Appointment['status'], reason?: string) => {
        const apt = appointments.find(a => a.id === id);
        if (apt) {
            let notes = apt.therapistNotes;
            if (newStatus === 'Cancelled' || newStatus === 'No-Show') {
                notes = `${notes ? notes + '\n' : ''}Status changed to ${newStatus} on ${new Date().toLocaleString()}. Reason: ${reason || 'N/A'}`;
            }
            updateAppointment({ ...apt, status: newStatus, therapistNotes: notes });
            if (selectedAppointment?.id === id) { // If modal is open, update selected appointment
                setSelectedAppointment(prev => prev ? { ...prev, status: newStatus, therapistNotes: notes } : null);
            }
            alert(`Appointment ${id} status changed to ${newStatus}.`);
        }
    }, [appointments, updateAppointment, selectedAppointment]);


    const handleOpenSmsModal = useCallback((appointment: Appointment) => {
        const customer = customers.find(c => c.id === appointment.customerId);
        const service = services.find(s => s.id === appointment.serviceId);
        if (!customer || !service) return;

        const defaultMessage = `Hi ${customer.name}, this is a confirmation for your appointment for a ${service.name} on ${new Date(appointment.date).toLocaleDateString()} at ${appointment.time}. We look forward to seeing you at Zenith Spa!`;
        
        setSelectedAppointment(appointment);
        setSmsContent(defaultMessage);
        setShowSmsModal(true);
    }, [customers, services]);
    
    const handleAddNewCustomer = useCallback(() => {
        if (!newCustomerData.name || !newCustomerData.phone) {
            alert('Name and Phone are required.');
            return;
        }
        const createdCustomer = addCustomer(newCustomerData);
        // Automatically select the new customer in the appointment form
        setNewAppointment(prev => ({ ...prev, customerId: createdCustomer.id }));
        setShowAddCustomerModal(false);
        // Fix: Reset newCustomerData to its initial state after adding
        setNewCustomerData({
          name: '', phone: '', email: '', dob: null, gender: '', notes: '', medicalHistory: '', photos: [], referralSource: '', isMember: false,
        });
    }, [addCustomer, newCustomerData]);

    const handleGenerateSmsFromAI = useCallback(async () => {
        if (!selectedAppointment) return;

        const customer = customers.find(c => c.id === selectedAppointment.customerId);
        const service = services.find(s => s.id === selectedAppointment.serviceId);
        if (!customer || !service) return;

        const prompt = `Generate a ${smsTone.toLowerCase()} and professional SMS to confirm a spa appointment. Keep it under 160 characters. Details: Customer name is ${customer.name}, service is "${service.name}", date is ${new Date(selectedAppointment.date).toLocaleDateString()}, and time is ${selectedAppointment.time}.`;

        setIsSmsLoading(true);
        const generatedContent = await generateSmsContent(prompt);
        setSmsContent(generatedContent);
        setIsSmsLoading(false);
    }, [selectedAppointment, customers, services, smsTone]);

    const handleSendSms = useCallback(() => {
        if (!selectedAppointment || !smsContent) return;
        const customer = customers.find(c => c.id === selectedAppointment.customerId);
        if (!customer) return;

        alert(`SMS sent to ${customer.name} (${customer.phone}):\n\n"${smsContent}"`);
        
        setShowSmsModal(false);
        setSelectedAppointment(null);
        setSmsContent('');
    }, [selectedAppointment, smsContent, customers]);

    const handleOpenAppointmentDetails = useCallback((apt: Appointment) => {
        setSelectedAppointment(apt);
        setShowEditModal(true);
        setEditingAppointmentId(apt.id);
    }, []);

    const handleCloseEditModal = useCallback(() => {
        setShowEditModal(false);
        setEditingAppointmentId(null);
        setSelectedAppointment(null);
    }, []);

    const handleRescheduleAppointment = useCallback((apt: Appointment) => {
        setNewAppointment({
            customerId: apt.customerId,
            serviceId: apt.serviceId,
            employeeId: apt.employeeId,
            date: apt.date, // Keep original date, user will change in modal
            time: apt.time, // Keep original time, user will change in modal
            recurrence: 'none', // Rescheduled singular appointment
            recurrenceEndDate: '',
            status: 'Scheduled', // Reset status to scheduled
            room: apt.room || '',
            therapistNotes: apt.therapistNotes || '',
            aftercareInstructions: apt.aftercareInstructions || '',
        });
        // Remove old appointment (conceptually, or change its status to 'Rescheduled')
        cancelAppointment(apt.id, 'Rescheduled by customer'); // Using cancel function for simplicity
        setShowAddModal(true);
        handleCloseEditModal();
    }, [cancelAppointment, handleCloseEditModal]);


    const handleBlockTimeSlot = useCallback(() => {
        if (!blockSlotDetails.date || !blockSlotDetails.startTime || !blockSlotDetails.endTime || !blockSlotDetails.reason) {
            alert('Please fill all details for blocking a time slot.');
            return;
        }

        const startDateTime = new Date(`${blockSlotDetails.date}T${blockSlotDetails.startTime}`);
        const endDateTime = new Date(`${blockSlotDetails.date}T${blockSlotDetails.endTime}`);

        if (startDateTime >= endDateTime) {
            alert('End time must be after start time.');
            return;
        }
        
        const duration = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60); // duration in minutes

        if (!checkAvailability(blockSlotDetails.date, blockSlotDetails.startTime, duration, blockSlotDetails.employeeId, blockSlotDetails.roomId)) {
             alert('The selected employee or room is already booked in this time frame.');
             return;
        }

        blockTimeSlot(blockSlotDetails.employeeId || null, blockSlotDetails.roomId || null, blockSlotDetails.date, blockSlotDetails.startTime, blockSlotDetails.endTime, blockSlotDetails.reason);
        setShowBlockSlotModal(false);
        setBlockSlotDetails({
            employeeId: '', roomId: '', date: new Date().toISOString().split('T')[0], startTime: '09:00', endTime: '18:00', reason: '',
        });
    }, [blockSlotDetails, blockTimeSlot, checkAvailability]);


    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    const calendarDays = Array.from({ length: firstDayOfMonth }, (_, i) => <div key={`empty-${i}`} className="border dark:border-gray-700"></div>);
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayAppointments = appointments.filter(apt => apt.date === dateStr);
        calendarDays.push(
            <div key={day} className="border dark:border-gray-700 p-2 min-h-[120px] relative">
                <div className="font-bold text-lg mb-1">{day}</div>
                <div className="text-xs space-y-1">
                    {dayAppointments.sort((a,b) => a.time.localeCompare(b.time)).map(apt => {
                        const customer = customers.find(c => c.id === apt.customerId);
                        const statusColorClass = {
                            'Scheduled': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
                            'Confirmed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
                            'Completed': 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                            'Cancelled': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 line-through',
                            'No-Show': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
                            'Blocked': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
                        }[apt.status];
                        const aptTitle = `${apt.time} - ${customer?.name || 'N/A'} (${services.find(s => s.id === apt.serviceId)?.name || 'N/A'}) - Room: ${apt.room || 'N/A'}`;
                        return (
                            <div 
                                key={apt.id} 
                                className={`p-1 rounded flex items-center justify-between cursor-pointer ${statusColorClass}`}
                                onClick={() => handleOpenAppointmentDetails(apt)}
                                title={aptTitle}
                            >
                                <span className="truncate">{apt.time} {customer?.name || 'Blocked'}</span>
                                {apt.recurrenceId && <span title="Recurring Appointment"><RefreshCw size={10} className="text-blue-700 dark:text-blue-300 flex-shrink-0 ml-1" /></span>}
                                {apt.status === 'Blocked' && <span title="Blocked Slot"><Slash size={10} className="text-yellow-700 dark:text-yellow-300 flex-shrink-0 ml-1" /></span>}
                            </div>
                        )
                    })}
                </div>
            </div>
        );
    }
    
    const sortedAppointments = useMemo(() => [...appointments].sort((a, b) => {
        const dateComparison = new Date(a.date).getTime() - new Date(b.date).getTime();
        if (dateComparison !== 0) return dateComparison;
        return a.time.localeCompare(b.time);
    }), [appointments]);
    
    const appointmentStatusClasses = (status: Appointment['status']) => {
        switch (status) {
            case 'Scheduled': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'Confirmed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'Completed': return 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
            case 'Cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            case 'No-Show': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
            case 'Blocked': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
            default: return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300';
        }
    };


    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Appointments</h2>
                <div className="flex items-center space-x-4">
                     <div className="flex space-x-1 p-1 bg-gray-200 dark:bg-gray-700 rounded-lg">
                        <button onClick={() => setView('calendar')} className={`px-3 py-1 rounded-md ${view === 'calendar' ? 'bg-white dark:bg-gray-800 shadow text-teal-600' : 'text-gray-600 dark:text-gray-300'}`} aria-label="Calendar View">
                            <span title="Calendar View"><CalendarIcon size={20} /></span>
                        </button>
                        <button onClick={() => setView('list')} className={`px-3 py-1 rounded-md ${view === 'list' ? 'bg-white dark:bg-gray-800 shadow text-teal-600' : 'text-gray-600 dark:text-gray-300'}`} aria-label="List View">
                            <span title="List View"><List size={20} /></span>
                        </button>
                    </div>
                    <button onClick={() => setShowBlockSlotModal(true)} className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 flex items-center space-x-2">
                        <span title="Block Time Slot"><Slash size={20} /></span>
                        <span>Block Slot</span>
                    </button>
                    <button onClick={() => setShowAddModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2">
                        <span title="Add Appointment"><Plus size={20} /></span>
                        <span>Add Appointment</span>
                    </button>
                </div>
            </div>
            
            {view === 'calendar' ? (
                <Card title="Appointment Calendar">
                    <div className="flex items-center justify-between mb-4">
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">&lt; Prev</button>
                        <h3 className="text-xl font-semibold">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                        <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Next &gt;</button>
                    </div>
                    <div className="grid grid-cols-7 text-center font-semibold border-b dark:border-gray-700 pb-2">
                        <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
                    </div>
                    <div className="grid grid-cols-7 border-t dark:border-gray-700">
                        {calendarDays}
                    </div>
                </Card>
            ) : (
                <Card title="Appointment List">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="border-b dark:border-gray-600">
                                <tr>
                                    <th className="p-2">Customer</th>
                                    <th className="p-2">Service</th>
                                    <th className="p-2">Employee</th>
                                    <th className="p-2">Room</th>
                                    <th className="p-2">Date & Time</th>
                                    <th className="p-2">Status</th>
                                    <th className="p-2 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedAppointments.length > 0 ? sortedAppointments.map(apt => {
                                    const customer = customers.find(c => c.id === apt.customerId);
                                    const service = services.find(s => s.id === apt.serviceId);
                                    const employee = employees.find(e => e.id === apt.employeeId);
                                    return (
                                        <tr key={apt.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            <td className="p-2">
                                                <div className="flex items-center">
                                                    <span>{apt.status === 'Blocked' ? 'Blocked Slot' : customer?.name || 'N/A'}</span>
                                                    {apt.recurrenceId && <span title="Recurring Appointment"><RefreshCw size={12} className="ml-2 text-blue-500" /></span>}
                                                </div>
                                            </td>
                                            <td className="p-2">{apt.status === 'Blocked' ? 'N/A' : service?.name || 'N/A'}</td>
                                            <td className="p-2">{apt.status === 'Blocked' ? (employees.find(e => e.id === apt.employeeId)?.name || 'N/A') : employee?.name || 'N/A'}</td>
                                            <td className="p-2">{apt.room || 'N/A'}</td>
                                            <td className="p-2">{new Date(apt.date).toLocaleDateString()} @ {apt.time}</td>
                                            <td className="p-2">
                                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${appointmentStatusClasses(apt.status)}`}>
                                                    {apt.status}
                                                </span>
                                            </td>
                                            <td className="p-2 text-center">
                                                <div className="flex items-center justify-center space-x-2">
                                                    {apt.status !== 'Blocked' && apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                                                        <>
                                                            <button onClick={() => handleChangeAppointmentStatus(apt.id, 'Confirmed')} className="text-green-600 hover:text-green-800 dark:hover:text-green-400" title="Mark as Confirmed">
                                                                <span title="Confirm"><CheckCircle size={20} /></span>
                                                            </button>
                                                            <button onClick={() => handleChangeAppointmentStatus(apt.id, 'Completed')} className="text-blue-600 hover:text-blue-800 dark:hover:text-blue-400" title="Mark as Completed">
                                                                <span title="Complete"><Clock size={20} /></span>
                                                            </button>
                                                            <button onClick={() => handleChangeAppointmentStatus(apt.id, 'No-Show')} className="text-orange-600 hover:text-orange-800 dark:hover:text-orange-400" title="Mark as No-Show">
                                                                <span title="No-Show"><User size={20} /></span>
                                                            </button>
                                                        </>
                                                    )}
                                                    <button onClick={() => handleOpenAppointmentDetails(apt)} className="text-teal-600 hover:text-teal-800 dark:hover:text-teal-400" title="View/Edit Details">
                                                        <span title="Edit"><Edit size={20} /></span>
                                                    </button>
                                                    {apt.status !== 'Blocked' && apt.status !== 'Cancelled' && (
                                                        <button onClick={() => cancelAppointment(apt.id, 'Manually cancelled')} className="text-red-600 hover:text-red-800 dark:hover:text-red-400" title="Cancel Appointment">
                                                            <span title="Cancel"><Ban size={20} /></span>
                                                        </button>
                                                    )}
                                                    {apt.status !== 'Blocked' && (
                                                        <button onClick={() => handleOpenSmsModal(apt)} className="text-purple-600 hover:text-purple-800 dark:hover:text-purple-400" title="Send SMS Notification">
                                                            <span title="Send SMS"><Mail size={20} /></span>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                }) : (
                                    <tr>
                                        <td colSpan={7} className="text-center p-4">No appointments found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">New Appointment</h3>
                        <div className="space-y-4">
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer</label>
                                <div className="flex items-center space-x-2">
                                     {newAppointment.customerId ? (
                                        <div className="flex items-center justify-between w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md">
                                            <span>{customers.find(c => c.id === newAppointment.customerId)?.name}</span>
                                            <button type="button" onClick={handleClearCustomer} className="text-red-500 hover:text-red-700" aria-label="Clear customer selection">
                                                <span title="Clear Customer"><X size={16}/></span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="relative w-full">
                                            <input
                                                type="text"
                                                placeholder="Search customer by name or phone..."
                                                value={customerSearch}
                                                onChange={handleCustomerSearchChange}
                                                className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                                aria-label="Search for customer"
                                            />
                                            {filteredCustomers.length > 0 && (
                                                <ul className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-900 border dark:border-gray-600 rounded shadow-lg max-h-40 overflow-y-auto">
                                                    {filteredCustomers.map(c => (
                                                        <li
                                                            key={c.id}
                                                            onClick={() => handleSelectCustomer(c)}
                                                            onKeyDown={(e) => e.key === 'Enter' && handleSelectCustomer(c)}
                                                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                                            tabIndex={0}
                                                        >
                                                            {c.name} <span className="text-sm text-gray-500">({c.phone})</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    )}
                                    <button onClick={() => setShowAddCustomerModal(true)} className="bg-teal-500 text-white p-2 rounded-lg hover:bg-teal-600 flex-shrink-0" aria-label="Add new customer">
                                        <span title="Add Customer"><Plus size={20} /></span>
                                    </button>
                                </div>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service</label>
                                <select 
                                    value={newAppointment.serviceId} 
                                    onChange={(e) => setNewAppointment({ ...newAppointment, serviceId: e.target.value })} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="">Select Service</option>
                                    {services.filter(s => s.type === 'service').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Employee</label>
                                <select value={newAppointment.employeeId} onChange={(e) => setNewAppointment({ ...newAppointment, employeeId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="">Select Employee</option>
                                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Room</label>
                                <select 
                                    value={newAppointment.room} 
                                    onChange={(e) => setNewAppointment({ ...newAppointment, room: e.target.value })} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="">Select Room</option>
                                    {settings.generalApp.rooms.filter(r => r.isBookable).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                                    <input type="date" value={newAppointment.date} onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
                                    <input 
                                        type="time" 
                                        value={newAppointment.time} 
                                        onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })} 
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                        step={getServiceDuration(newAppointment.serviceId) * 60} // Set time step to service duration in seconds
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recurrence</label>
                                <select value={newAppointment.recurrence} onChange={(e) => setNewAppointment({ ...newAppointment, recurrence: e.target.value as AppointmentFormState['recurrence'] })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="none">Does not repeat</option>
                                    <option value="weekly">Weekly</option>
                                    <option value="monthly">Monthly</option>
                                </select>
                            </div>
                            {newAppointment.recurrence !== 'none' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Repeat Until</label>
                                    <input type="date" value={newAppointment.recurrenceEndDate} onChange={(e) => setNewAppointment({ ...newAppointment, recurrenceEndDate: e.target.value })} min={newAppointment.date} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                            )}
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={handleAddAppointment} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Save</button>
                        </div>
                    </div>
                </div>
            )}
            
            {showEditModal && selectedAppointment && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Edit Appointment</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer</label>
                                <p className="w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md">
                                    {customers.find(c => c.id === selectedAppointment.customerId)?.name}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service</label>
                                <select 
                                    value={selectedAppointment.serviceId} 
                                    onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, serviceId: e.target.value } : null)} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    {services.filter(s => s.type === 'service').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Employee</label>
                                <select 
                                    value={selectedAppointment.employeeId} 
                                    onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, employeeId: e.target.value } : null)} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Room</label>
                                <select 
                                    value={selectedAppointment.room || ''} 
                                    onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, room: e.target.value } : null)} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="">Select Room</option>
                                    {settings.generalApp.rooms.filter(r => r.isBookable).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                                    <input 
                                        type="date" 
                                        value={selectedAppointment.date} 
                                        onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, date: e.target.value } : null)} 
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
                                    <input 
                                        type="time" 
                                        value={selectedAppointment.time} 
                                        onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, time: e.target.value } : null)} 
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" 
                                        step={getServiceDuration(selectedAppointment.serviceId) * 60}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                                <select 
                                    value={selectedAppointment.status} 
                                    onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, status: e.target.value as Appointment['status'] } : null)} 
                                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                >
                                    <option value="Scheduled">Scheduled</option>
                                    <option value="Confirmed">Confirmed</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Cancelled">Cancelled</option>
                                    <option value="No-Show">No-Show</option>
                                </select>
                            </div>
                            {(selectedEmployee?.designation === 'Therapist' || selectedEmployee?.designation === 'Manager') && 
                            (selectedAppointment.status === 'Completed' || new Date(`${selectedAppointment.date}T${selectedAppointment.time}`) < new Date()) && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Therapist Notes</label>
                                        <textarea
                                            value={selectedAppointment.therapistNotes || ''}
                                            onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, therapistNotes: e.target.value } : null)}
                                            rows={3}
                                            className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                            disabled={selectedAppointment.status === 'Cancelled' || selectedAppointment.status === 'Blocked'}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aftercare Instructions</label>
                                        <textarea
                                            value={selectedAppointment.aftercareInstructions || ''}
                                            onChange={(e) => setSelectedAppointment(prev => prev ? { ...prev, aftercareInstructions: e.target.value } : null)}
                                            rows={3}
                                            className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                            disabled={selectedAppointment.status === 'Cancelled' || selectedAppointment.status === 'Blocked'}
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={handleCloseEditModal} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={() => cancelAppointment(selectedAppointment.id, 'Manually cancelled')} className="px-4 py-2 bg-red-600 text-white rounded-lg">Cancel Appointment</button>
                            <button onClick={() => handleRescheduleAppointment(selectedAppointment)} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Reschedule</button>
                            <button onClick={handleUpdateAppointment} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Save Changes</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Customer Modal */}
            {showAddCustomerModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold mb-4">Add New Customer</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                                <input type="text" placeholder="Full Name" value={newCustomerData.name} onChange={(e) => setNewCustomerData({ ...newCustomerData, name: e.target.value })} className="mt-1 w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                                <input type="text" placeholder="Phone Number" value={newCustomerData.phone} onChange={(e) => setNewCustomerData({ ...newCustomerData, phone: e.target.value })} className="mt-1 w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <label className="flex items-center pt-2">
                                <input type="checkbox" checked={newCustomerData.isMember} onChange={(e) => setNewCustomerData({ ...newCustomerData, isMember: e.target.checked })} className="form-checkbox h-5 w-5 text-teal-600" />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">Is Regular Member?</span>
                            </label>
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowAddCustomerModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-700">Cancel</button>
                            <button onClick={handleAddNewCustomer} className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">Save & Select</button>
                        </div>
                    </div>
                </div>
            )}

            {/* SMS Modal */}
            {showSmsModal && selectedAppointment && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold mb-4">Send SMS Notification</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Customer</label>
                                <input type="text" value={customers.find(c => c.id === selectedAppointment.customerId)?.name || 'N/A'} readOnly className="w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">SMS Tone</label>
                                <select value={smsTone} onChange={(e) => setSmsTone(e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="Friendly">Friendly</option>
                                    <option value="Professional">Professional</option>
                                    <option value="Concise">Concise</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Message Content</label>
                                <textarea value={smsContent} onChange={(e) => setSmsContent(e.target.value)} rows={4} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
                            </div>
                            <button onClick={handleGenerateSmsFromAI} disabled={isSmsLoading} className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center space-x-2">
                                {isSmsLoading ? (
                                    <span>Generating...</span>
                                ) : (
                                    <>
                                        <Sparkles size={20} /><span>Generate with AI</span>
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowSmsModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={handleSendSms} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Send SMS</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Block Time Slot Modal */}
            {showBlockSlotModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold mb-4">Block Time Slot</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                                <input type="date" value={blockSlotDetails.date} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, date: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time</label>
                                    <input type="time" value={blockSlotDetails.startTime} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, startTime: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Time</label>
                                    <input type="time" value={blockSlotDetails.endTime} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, endTime: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Employee (Optional)</label>
                                <select value={blockSlotDetails.employeeId} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, employeeId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="">Select Employee</option>
                                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Room (Optional)</label>
                                <select value={blockSlotDetails.roomId} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, roomId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                    <option value="">Select Room</option>
                                    {settings.generalApp.rooms.filter(r => r.isBookable).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason for Blocking</label>
                                <textarea value={blockSlotDetails.reason} onChange={(e) => setBlockSlotDetails({ ...blockSlotDetails, reason: e.target.value })} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowBlockSlotModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={handleBlockTimeSlot} className="px-4 py-2 bg-orange-600 text-white rounded-lg">Block Slot</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Appointments;