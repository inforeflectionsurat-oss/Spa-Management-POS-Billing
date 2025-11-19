import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { Appointment, Customer, Service, Invoice, Employee } from '../types';
import Card from '../components/Card';
import ThermalReceipt from '../components/ThermalReceipt'; // Import ThermalReceipt
import { generateSmsContent } from '../services/geminiService';
import { Calendar as CalendarIcon, List, Mail, Sparkles, Plus, X, RefreshCw, Edit, Ban, CheckCircle, Clock, Info, Slash, User, Sun, CalendarDays, FileDown, MessageSquare, ReceiptText } from 'lucide-react';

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

type ViewMode = 'dayCalendar' | 'weekCalendar' | 'monthCalendar' | 'list';

// Helper to get day name for week view
const getDayName = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short' });

// Helper to generate time slots
const generateTimeSlots = (startHour: number, endHour: number, intervalMinutes: number) => {
  const slots = [];
  for (let h = startHour; h < endHour; h++) {
    for (let m = 0; m < 60; m += intervalMinutes) {
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return slots;
};

const timeSlots = generateTimeSlots(8, 20, 30); // 8 AM to 8 PM, 30-minute intervals


const Appointments: React.FC = () => {
    const { appointments, setAppointments, customers, services, employees, addCustomer, settings, updateAppointment, cancelAppointment, blockTimeSlot, completeAppointmentAndGenerateInvoice, generatePreviewBill } = useAppContext();
    const [view, setView] = useState<ViewMode>('monthCalendar'); // Default to month calendar
    const [currentDate, setCurrentDate] = useState(new Date());
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [newAppointment, setNewAppointment] = useState<AppointmentFormState>(initialFormState);
    const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);

    const [showSmsModal, setShowSmsModal] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [smsContent, setSmsContent] = useState('');
    const [isSmsLoading, setIsSmsLoading] = useState(false);
    const [smsTone, setSmsTone] = useState('Friendly');

    const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
    const [newCustomerData, setNewCustomerData] = useState<Omit<Customer, 'id' | 'loyaltyPoints'>>({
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
    });

    const [customerSearch, setCustomerSearch] = useState('');

    const [showBlockSlotModal, setShowBlockSlotModal] = useState(false);
    const [blockSlotDetails, setBlockSlotDetails] = useState({
        employeeId: '',
        roomId: '',
        date: new Date().toISOString().split('T')[0],
        startTime: '09:00',
        endTime: '18:00',
        reason: '',
    });

    const [invoiceToPrint, setInvoiceToPrint] = useState<Invoice | null>(null); // State for invoice display modal
    const [billPreviewData, setBillPreviewData] = useState<Invoice | null>(null); // State for current bill preview modal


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
        setCustomerSearch('');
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
            if (apt.id === excludeAppointmentId) return false;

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
        const selectedService = services.find(s => s.id === newAppointment.serviceId);

        if (!newAppointment.customerId || !newAppointment.serviceId || !newAppointment.employeeId) {
            alert('Please fill all required fields: Customer, Service, and Employee.');
            return;
        }

        if (selectedService?.roomRequired && !newAppointment.room) {
            alert('This service requires a room. Please select a room.');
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
                    break;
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
        setNewAppointment(initialFormState);
    }, [newAppointment, setAppointments, getServiceDuration, checkAvailability, services]);

    const handleUpdateAppointment = useCallback(() => {
        if (!editingAppointmentId || !selectedAppointment) return;

        const serviceForUpdate = services.find(s => s.id === selectedAppointment.serviceId);
        if (serviceForUpdate?.roomRequired && !selectedAppointment.room) {
            alert('This service requires a room. Please select a room.');
            return;
        }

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
    }, [editingAppointmentId, selectedAppointment, updateAppointment, getServiceDuration, checkAvailability, services]);

    const handleChangeAppointmentStatus = useCallback((id: string, newStatus: Appointment['status'], reason?: string) => {
        const apt = appointments.find(a => a.id === id);
        if (apt) {
            let notes = apt.therapistNotes;
            if (newStatus === 'Cancelled' || newStatus === 'No-Show') {
                notes = `${notes ? notes + '\n' : ''}Status changed to ${newStatus} on ${new Date().toLocaleString()}. Reason: ${reason || 'N/A'}`;
            }
            updateAppointment({ ...apt, status: newStatus, therapistNotes: notes });
            if (selectedAppointment?.id === id) {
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
        setNewAppointment(prev => ({ ...prev, customerId: createdCustomer.id }));
        setShowAddCustomerModal(false);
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
            date: apt.date,
            time: apt.time,
            recurrence: 'none',
            recurrenceEndDate: '',
            status: 'Scheduled',
            room: apt.room || '',
            therapistNotes: apt.therapistNotes || '',
            aftercareInstructions: apt.aftercareInstructions || '',
        });
        cancelAppointment(apt.id, 'Manually cancelled for reschedule');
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
        
        const duration = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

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

    const handleGenerateInvoiceFromAppointment = useCallback(() => {
        if (!selectedAppointment || selectedAppointment.status === 'Blocked') {
            alert('Cannot generate invoice for a blocked slot or if no appointment is selected.');
            return;
        }
        // Only allow invoice generation for non-completed, non-cancelled, non-no-show, non-blocked
        if (['Completed', 'Cancelled', 'No-Show'].includes(selectedAppointment.status)) {
            alert(`Invoice already generated or appointment status is '${selectedAppointment.status}'.`);
            return;
        }
        if (!selectedAppointment.customerId || !selectedAppointment.serviceId || !selectedAppointment.employeeId) {
            alert('Appointment is missing customer, service, or employee information. Cannot generate invoice.');
            return;
        }

        const newInvoice = completeAppointmentAndGenerateInvoice(selectedAppointment.id);
        if (newInvoice) {
            setInvoiceToPrint(newInvoice);
            handleCloseEditModal();
        } else {
            alert('Failed to generate invoice. Please check appointment details.');
        }
    }, [selectedAppointment, completeAppointmentAndGenerateInvoice, handleCloseEditModal]);

    const handleGenerateCurrentBill = useCallback(() => {
        if (!selectedAppointment || selectedAppointment.status === 'Blocked') {
            alert('Cannot generate a current bill for a blocked slot or if no appointment is selected.');
            return;
        }
        if (['Completed', 'Cancelled', 'No-Show'].includes(selectedAppointment.status)) {
            alert(`Appointment status is '${selectedAppointment.status}'. Please use 'Generate Invoice' for completed appointments.`);
            return;
        }
        if (!selectedAppointment.customerId || !selectedAppointment.serviceId || !selectedAppointment.employeeId) {
            alert('Appointment is missing customer, service, or employee information. Cannot generate current bill.');
            return;
        }

        const preview = generatePreviewBill(selectedAppointment.id);
        if (preview) {
            setBillPreviewData(preview);
        } else {
            alert('Failed to generate current bill preview. Please check appointment details.');
        }
    }, [selectedAppointment, generatePreviewBill]);


    // Calendar & List View Logic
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

    // --- Day & Week View Specific Logic ---
    const getAppointmentsForDate = useCallback((date: Date) => {
        const dateString = date.toISOString().split('T')[0];
        return appointments.filter(apt => apt.date === dateString)
                           .sort((a, b) => a.time.localeCompare(b.time));
    }, [appointments]);

    const getWeekRange = useCallback((date: Date) => {
        const startOfWeek = new Date(date);
        startOfWeek.setDate(date.getDate() - date.getDay()); // Sunday
        const weekDays = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            return d;
        });
        return weekDays;
    }, []);

    const weekDays = useMemo(() => getWeekRange(currentDate), [currentDate, getWeekRange]);

    const renderAppointmentBlock = useCallback((apt: Appointment, dayStartHour: number) => {
        const service = services.find(s => s.id === apt.serviceId);
        const customer = customers.find(c => c.id === apt.customerId);
        const duration = getServiceDuration(apt.serviceId);
        
        const [aptHour, aptMinute] = apt.time.split(':').map(Number);
        
        // Calculate top position and height in percentages or pixels
        // Assuming the grid spans from 8 AM to 8 PM (12 hours * 60 minutes = 720 minutes)
        // Each slot is 30 minutes
        const totalMinutesInView = (20 - dayStartHour) * 60; // Total displayable minutes (8 AM to 8 PM)
        const offsetMinutes = (aptHour - dayStartHour) * 60 + aptMinute;

        const top = (offsetMinutes / totalMinutesInView) * 100;
        const height = (duration / totalMinutesInView) * 100;

        const statusColorClass = appointmentStatusClasses(apt.status);

        return (
            <div
                key={apt.id}
                className={`absolute w-[calc(100%-4px)] left-[2px] rounded-md p-1 text-white text-xs overflow-hidden cursor-pointer shadow-md ${statusColorClass}`}
                style={{ top: `${top}%`, height: `${height}%`, lineHeight: '1.2' }}
                onClick={() => handleOpenAppointmentDetails(apt)}
                title={`${apt.time} - ${customer?.name || 'Blocked'} (${service?.name || 'N/A'})`}
            >
                <span className="font-semibold block truncate">{apt.time} - {customer?.name || 'Blocked'}</span>
                <span className="block truncate">{service?.name || apt.therapistNotes || ''}</span>
            </div>
        );
    }, [services, customers, getServiceDuration, appointmentStatusClasses, handleOpenAppointmentDetails]);

    // Handle printing once invoiceToPrint is set (for FINAL invoices)
    useEffect(() => {
        if (invoiceToPrint) {
            const printReceipt = () => {
                const printableContent = document.querySelector('.printable-receipt');
                if (printableContent) {
                    const originalBody = document.body.innerHTML;
                    const originalTitle = document.title; // Save original title
                    document.title = "Zenith Spa - Invoice"; // Set title for printout

                    // Temporarily set body to only the receipt for printing
                    document.body.innerHTML = printableContent.innerHTML;
                    window.print();
                    // Restore original body content
                    document.body.innerHTML = originalBody;
                    document.title = originalTitle; // Restore original title
                    // A full page reload might be needed for a complex app to re-mount React completely
                    // For simpler apps, React might recover after the browser restores the DOM.
                    window.location.reload(); // Force reload to re-mount React app
                } else {
                    window.print(); // Fallback if printable-receipt is not found
                }
            };

            // Small delay to ensure modal is rendered before printing
            const timer = setTimeout(printReceipt, 100);
            return () => clearTimeout(timer);
        }
    }, [invoiceToPrint]);


    // Invoice Display Modal component (reused from Billing)
    const InvoiceDisplayModal: React.FC<{ invoice: Invoice; onClose: () => void; }> = ({ invoice, onClose }) => (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl relative w-full max-w-sm overflow-hidden flex flex-col items-center">
                <div className="p-6 w-full text-center">
                    <h3 className="text-2xl font-bold text-green-600 mb-2">Invoice Generated!</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-4">Invoice ID: <span className="font-semibold">{invoice.id}</span></p>
                    <div className="printable-receipt border-t border-b border-gray-200 dark:border-gray-700 py-4 w-full">
                        <ThermalReceipt invoice={invoice} settings={settings} services={services} employees={employees} />
                    </div>
                    <div className="flex flex-col space-y-3 mt-6 w-full">
                        <button onClick={() => setInvoiceToPrint(invoice)} className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition">
                            Print Receipt Again
                        </button>
                        <button onClick={() => alert("Generating PDF (Conceptual)")} className="w-full bg-indigo-600 text-white p-3 rounded-lg font-bold hover:bg-indigo-700 transition flex items-center justify-center space-x-2">
                            <FileDown size={20} /><span>Share as PDF</span>
                        </button>
                        <button onClick={() => alert("Sharing invoice via WhatsApp (Conceptual)")} className="w-full bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 transition flex items-center justify-center space-x-2">
                            <MessageSquare size={20} /><span>Share via WhatsApp</span>
                        </button>
                        <button onClick={onClose} className="w-full bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg font-bold hover:bg-gray-400 dark:hover:bg-gray-600 transition">
                            Done
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    // New Bill Preview Modal
    const BillPreviewModal: React.FC<{ bill: Invoice; onClose: () => void; onFinalize: () => void; }> = ({ bill, onClose, onFinalize }) => {
        const handlePrintPreview = () => {
            const printableContent = document.querySelector('.printable-bill-preview');
            if (printableContent) {
                const printWindow = window.open('', '', 'height=600,width=400');
                if (printWindow) {
                    printWindow.document.write('<html><head><title>Zenith Spa - Current Bill</title>');
                    // Copy print styles from index.html
                    printWindow.document.write(`<style>
                        body { font-family: 'Poppins', sans-serif; }
                        @media print {
                          body * { visibility: hidden; }
                          .printable-receipt, .printable-receipt * { visibility: visible; }
                          .printable-receipt { position: absolute; left: 0; top: 0; width: 100%; }
                          .printable-receipt .bg-white.dark\\:bg-gray-800 { background-color: white !important; }
                          .printable-receipt .text-black { color: black !important; }
                          .printable-receipt table, .printable-receipt th, .printable-receipt td { color: black !important; border-color: black !important; }
                          @page { size: 80mm auto; margin: 0; }
                        }
                    </style>`);
                    printWindow.document.write('</head><body>');
                    printWindow.document.write(printableContent.innerHTML);
                    printWindow.document.write('</body></html>');
                    printWindow.document.close();
                    printWindow.focus();
                    printWindow.print();
                    printWindow.close();
                }
            } else {
                window.print(); // Fallback
            }
        };

        return (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl relative w-full max-w-sm overflow-hidden flex flex-col items-center">
                    <div className="p-6 w-full text-center">
                        <h3 className="text-2xl font-bold text-teal-600 mb-2">Current Bill Preview</h3>
                        <p className="text-gray-700 dark:text-gray-300 mb-4">For Appointment: <span className="font-semibold">{selectedAppointment?.id}</span></p>
                        <div className="printable-bill-preview border-t border-b border-gray-200 dark:border-gray-700 py-4 w-full">
                            <ThermalReceipt invoice={bill} settings={settings} services={services} employees={employees} />
                        </div>
                        <div className="flex flex-col space-y-3 mt-6 w-full">
                            <button onClick={handlePrintPreview} className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition">
                                Print Current Bill
                            </button>
                            <button 
                                onClick={onFinalize} 
                                className="w-full bg-green-600 text-white p-3 rounded-lg font-bold hover:bg-green-700 transition flex items-center justify-center space-x-2"
                                title="Generate Final Invoice & Mark as Completed"
                            >
                                <ReceiptText size={20} /><span>Generate Final Invoice</span>
                            </button>
                            <button onClick={onClose} className="w-full bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg font-bold hover:bg-gray-400 dark:hover:bg-gray-600 transition">
                                Close Preview
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };


    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Appointments</h2>
                <div className="flex items-center space-x-4">
                     <div className="flex space-x-1 p-1 bg-gray-200 dark:bg-gray-700 rounded-lg">
                        <button onClick={() => setView('dayCalendar')} className={`px-3 py-1 rounded-md ${view === 'dayCalendar' ? 'bg-white dark:bg-gray-800 shadow text-teal-600' : 'text-gray-600 dark:text-gray-300'}`} aria-label="Day View">
                            <span title="Day View"><Sun size={20} /></span>
                        </button>
                        <button onClick={() => setView('weekCalendar')} className={`px-3 py-1 rounded-md ${view === 'weekCalendar' ? 'bg-white dark:bg-gray-800 shadow text-teal-600' : 'text-gray-600 dark:text-gray-300'}`} aria-label="Week View">
                            <span title="Week View"><CalendarDays size={20} /></span>
                        </button>
                        <button onClick={() => setView('monthCalendar')} className={`px-3 py-1 rounded-md ${view === 'monthCalendar' ? 'bg-white dark:bg-gray-800 shadow text-teal-600' : 'text-gray-600 dark:text-gray-300'}`} aria-label="Month View">
                            <span title="Month View"><CalendarDays size={20} /></span>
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
            
            {view === 'monthCalendar' && (
                <Card title="Appointment Calendar">
                    <div className="flex items-center justify-between mb-4">
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setMonth(prev.getMonth() - 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">&lt; Prev</button>
                        <h3 className="text-xl font-semibold">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setMonth(prev.getMonth() + 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Next &gt;</button>
                    </div>
                    <div className="grid grid-cols-7 text-center font-semibold border-b dark:border-gray-700 pb-2">
                        <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
                    </div>
                    <div className="grid grid-cols-7 border-t dark:border-gray-700">
                        {calendarDays}
                    </div>
                </Card>
            )}

            {view === 'dayCalendar' && (
                <Card title={`Daily Schedule for ${currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`}>
                    <div className="flex items-center justify-between mb-4">
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setDate(prev.getDate() - 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">&lt; Prev Day</button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 rounded-md bg-teal-600 text-white hover:bg-teal-700">Today</button>
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setDate(prev.getDate() + 1)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Next Day &gt;</button>
                    </div>
                    <div className="relative overflow-y-auto h-[500px] border dark:border-gray-700 rounded-lg">
                        <div className="grid grid-cols-[60px_1fr] min-h-full">
                            {/* Time labels */}
                            <div className="sticky left-0 bg-white dark:bg-gray-800 border-r dark:border-gray-700 z-10 flex flex-col">
                                {timeSlots.map(time => (
                                    <div key={time} className="h-[30px] flex items-center justify-end pr-2 text-xs text-gray-500 border-b border-dashed dark:border-gray-700 -mt-[1px] last:border-b-0">
                                        {time}
                                    </div>
                                ))}
                            </div>
                            {/* Appointments Grid */}
                            <div className="relative h-full">
                                {timeSlots.map((time, index) => (
                                    <div key={index} className="h-[30px] border-b border-dashed dark:border-gray-700 last:border-b-0"></div>
                                ))}
                                {getAppointmentsForDate(currentDate).map(apt => renderAppointmentBlock(apt, 8))}
                            </div>
                        </div>
                    </div>
                </Card>
            )}

            {view === 'weekCalendar' && (
                <Card title={`Weekly Schedule for ${weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}>
                    <div className="flex items-center justify-between mb-4">
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setDate(prev.getDate() - 7)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">&lt; Prev Week</button>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 rounded-md bg-teal-600 text-white hover:bg-teal-700">This Week</button>
                        <button onClick={() => setCurrentDate(prev => new Date(prev.setDate(prev.getDate() + 7)))} className="px-3 py-1 rounded-md bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600">Next Week &gt;</button>
                    </div>
                    <div className="relative overflow-x-auto h-[500px] border dark:border-gray-700 rounded-lg">
                        <div className="grid grid-cols-[60px_repeat(7,1fr)] min-w-[800px]">
                            {/* Header Row: Empty cell + Days */}
                            <div className="sticky left-0 bg-white dark:bg-gray-800 border-r dark:border-gray-700 z-20"></div>
                            {weekDays.map(day => (
                                <div key={day.toISOString().split('T')[0]} className="text-center font-semibold p-2 border-b border-r dark:border-gray-700 bg-white dark:bg-gray-800 z-10">
                                    {getDayName(day)} <br /> {day.getDate()}
                                </div>
                            ))}

                            {/* Time slots and appointments */}
                            <div className="contents">
                                {/* Time labels column */}
                                <div className="sticky left-0 bg-white dark:bg-gray-800 border-r dark:border-gray-700 z-10 flex flex-col">
                                    {timeSlots.map(time => (
                                        <div key={time} className="h-[30px] flex items-center justify-end pr-2 text-xs text-gray-500 border-b border-dashed dark:border-gray-700 -mt-[1px] last:border-b-0">
                                            {time}
                                        </div>
                                    ))}
                                </div>
                                {/* Day columns with appointments */}
                                {weekDays.map(day => (
                                    <div key={day.toISOString().split('T')[0]} className="relative border-r dark:border-gray-700">
                                        {/* Background grid lines */}
                                        {timeSlots.map((time, index) => (
                                            <div key={index} className="h-[30px] border-b border-dashed dark:border-gray-700 last:border-b-0"></div>
                                        ))}
                                        {getAppointmentsForDate(day).map(apt => renderAppointmentBlock(apt, 8))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </Card>
            )}

            {view === 'list' && (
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
                                        <tr key={apt.id} className="border-b dark:border-gray-700">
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
                                                        <span title="Edit"><Info size={20} /></span>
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
                                    {services.filter(s => s.type === 'service' && s.isActive).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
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
                                    required={services.find(s => s.id === newAppointment.serviceId)?.roomRequired}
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
                                        step={getServiceDuration(newAppointment.serviceId) * 60}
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
                                    {services.filter(s => s.type === 'service' && s.isActive).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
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
                                    required={services.find(s => s.id === selectedAppointment.serviceId)?.roomRequired}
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
                            {(() => {
                                const employeeForNotes = employees.find(e => e.id === selectedAppointment.employeeId);
                                if ((employeeForNotes?.designation === 'Therapist' || employeeForNotes?.designation === 'Manager') && 
                                    (selectedAppointment.status === 'Completed' || new Date(`${selectedAppointment.date}T${selectedAppointment.time}`) < new Date())) {
                                    return (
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
                                    );
                                }
                                return null;
                            })()}
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={handleCloseEditModal} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            {selectedAppointment.status !== 'Blocked' && selectedAppointment.status !== 'Completed' && selectedAppointment.status !== 'Cancelled' && (
                                <button 
                                    onClick={handleGenerateCurrentBill} 
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    title="Generate Current Bill"
                                >
                                    Generate Current Bill
                                </button>
                            )}
                            {selectedAppointment.status !== 'Blocked' && selectedAppointment.status !== 'Completed' && selectedAppointment.status !== 'Cancelled' && (
                                <button 
                                    onClick={handleGenerateInvoiceFromAppointment} 
                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                                    title="Generate Final Invoice & Mark as Completed"
                                >
                                    Generate Invoice
                                </button>
                            )}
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

            {invoiceToPrint && (
                <InvoiceDisplayModal invoice={invoiceToPrint} onClose={() => setInvoiceToPrint(null)} />
            )}

            {billPreviewData && selectedAppointment && (
                <BillPreviewModal 
                    bill={billPreviewData} 
                    onClose={() => setBillPreviewData(null)}
                    onFinalize={() => {
                        handleCloseEditModal(); // Close the edit modal first
                        const newInvoice = completeAppointmentAndGenerateInvoice(selectedAppointment.id); // Finalize the actual invoice
                        if (newInvoice) {
                            setInvoiceToPrint(newInvoice); // Trigger the full invoice display/print flow
                        } else {
                            alert('Failed to generate final invoice.');
                        }
                        setBillPreviewData(null); // Clear the preview
                    }} 
                />
            )}
        </div>
    );
};

export default Appointments;