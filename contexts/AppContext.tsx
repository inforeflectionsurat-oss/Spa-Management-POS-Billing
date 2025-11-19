import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from 'react';
import type { Customer, Service, Employee, Invoice, Appointment, Expense, AppSettings, Membership, MembershipUsage, CompanyDetailsSettings, UserProfileSettings, UserRoleManagementSettings, GeneralAppSettings, ThermalPrintSettings, BarcodeSettings, SignatureSettings, AutomationSettings, BanksPaymentSettings, IntegrationsSettings, SocialLinksSettings, User, Role, BankAccount, Integration, ReminderConfig, BusinessHour, Holiday, EmployeeAttendance, EmployeeLeaveApplication, InvoiceItem, Room } from '../types';

interface AppContextType {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  services: Service[];
  setServices: React.Dispatch<React.SetStateAction<Service[]>>;
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  appointments: Appointment[];
  setAppointments: React.Dispatch<React.SetStateAction<Appointment[]>>;
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  memberships: Membership[];
  setMemberships: React.Dispatch<React.SetStateAction<Membership[]>>;
  membershipUsages: MembershipUsage[];
  setMembershipUsages: React.Dispatch<React.SetStateAction<MembershipUsage[]>>;
  addInvoice: (invoice: Omit<Invoice, 'id'>) => Invoice;
  addCustomer: (customer: Omit<Customer, 'id' | 'loyaltyPoints'>) => Customer;
  updateCustomer: (updatedCustomer: Customer) => void;
  addService: (service: Omit<Service, 'id'>) => Service;
  addMembershipUsage: (usage: Omit<MembershipUsage, 'id'>) => void;
  updateEmployee: (updatedEmployee: Employee) => void;
  markEmployeeAttendance: (employeeId: string, status: EmployeeAttendance['status'], checkInTime?: string, checkOutTime?: string) => void;
  applyEmployeeLeave: (employeeId: string, leaveApplication: Omit<EmployeeLeaveApplication, 'id' | 'status'>) => void;
  updateAppointment: (updatedAppointment: Appointment) => void;
  cancelAppointment: (appointmentId: string, reason?: string) => void;
  blockTimeSlot: (employeeId: string | null, roomId: string | null, date: string, startTime: string, endTime: string, reason: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Fix: Add an interface for initialData to ensure correct type inference for string literal union types.
interface InitialDataType {
  customers: Customer[];
  services: Service[];
  employees: Employee[];
  invoices: Invoice[];
  appointments: Appointment[];
  expenses: Expense[];
  settings: AppSettings;
  memberships: Membership[];
  membershipUsages: MembershipUsage[];
}

const defaultThermalPrintSettings: ThermalPrintSettings = {
  printTerms: true,
  printCompanyDetails: true,
  printItemDescription: false,
  printTaxableAmount: true,
  showHSN: false,
  showCashReceived: true,
  companyLogo: null,
  showGoogleReviewsQR: false,
  showPaymentQR: true,
  orgNameFontSize: 24,
  companyNameFontSize: 18,
  selectedPrinter: 'Epson TM-T20II',
  notes: 'Thank you for your visit! We hope to see you again soon.'
};

const defaultBusinessHours: BusinessHour[] = [
  { day: 'Monday', isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Tuesday', isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Wednesday', isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Thursday', isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Friday', isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Saturday', isOpen: true, openTime: '10:00', closeTime: '16:00' },
  { day: 'Sunday', isOpen: false },
];

const defaultReminderConfig: ReminderConfig = {
  enabled: true,
  deliveryChannels: { sms: true, email: false, whatsapp: false },
  timing: '24 hours before',
  messageTemplate: 'Hi {customerName}, this is a reminder for your {serviceName} appointment on {date} at {time}. We look forward to seeing you at Zenith Spa!'
};

const initialRooms: Room[] = [
  { id: 'ROOM-001', name: 'Tranquility Suite', capacity: 2, isBookable: true },
  { id: 'ROOM-002', name: 'Serenity Room', capacity: 1, isBookable: true },
  { id: 'ROOM-003', name: 'Harmony Nook', capacity: 1, isBookable: true },
];

const initialData: InitialDataType = {
    customers: [
        { id: 'CUST-001', name: 'Alice Johnson', phone: '555-0101', email: 'alice.j@example.com', dob: '1985-04-20', gender: 'Female', notes: 'Prefers quiet environment.', medicalHistory: 'No known allergies.', photos: [], referralSource: 'Website', loyaltyPoints: 150, isMember: true, membershipId: 'MEM-001', membershipExpiry: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(), membershipNumber: 'ZNTH-001' },
        { id: 'CUST-002', name: 'Bob Smith', phone: '555-0102', email: 'bob.s@example.com', dob: '1990-11-15', gender: 'Male', notes: 'First-time visitor.', medicalHistory: '', photos: [], referralSource: 'Friend Referral', loyaltyPoints: 75, isMember: false },
        { id: 'CUST-003', name: 'Charlie Brown', phone: '555-0103', email: 'charlie.b@example.com', dob: '1978-01-01', gender: 'Other', notes: 'Loves deep tissue massages.', medicalHistory: 'Back pain issues.', photos: [], referralSource: 'Social Media', loyaltyPoints: 200, isMember: false },
    ],
    services: [
        { id: 'SERV-001', name: 'Swedish Massage (60 min)', price: 80, type: 'service', defaultDurationMinutes: 60 },
        { id: 'SERV-002', name: 'Deep Tissue Massage (60 min)', price: 95, type: 'service', defaultDurationMinutes: 60 },
        { id: 'SERV-003', name: 'Aromatherapy Facial', price: 70, type: 'service', defaultDurationMinutes: 75 },
        { id: 'PROD-001', name: 'Organic Lavender Oil', price: 25, type: 'product', stock: 50 },
        { id: 'PACK-001', name: 'Relaxation Package', price: 140, type: 'package', packageItems: ['SERV-001', 'PROD-001'] },
    ],
    employees: [
        { id: 'EMP-001', name: 'Clara Oswald', phone: '555-0301', email: 'clara.oswald@zenith.com', gender: 'Female', address: '101 Time Rd, London', designation: 'Therapist', profilePhoto: null, employmentType: 'commission', commissionRate: 0.20, attendanceRecords: [], leaveBalance: { 'sick': 10, 'casual': 15, 'annual': 20 }, leaveApplications: [] },
        { id: 'EMP-002', name: 'Dan Lewis', phone: '555-0302', email: 'dan.lewis@zenith.com', gender: 'Male', address: '202 Tardis St, Cardiff', designation: 'Receptionist', profilePhoto: null, employmentType: 'salaried', salary: 3500, attendanceRecords: [], leaveBalance: { 'sick': 7, 'casual': 20, 'annual': 15 }, leaveApplications: [] },
    ],
    memberships: [
        { id: 'MEM-001', name: 'Silver Wellness', price: 50, durationMonths: 1, benefits: ['10% off all services', 'Priority booking', '1 free sauna session per month'] },
        { id: 'MEM-002', name: 'Gold Serenity', price: 120, durationMonths: 3, benefits: ['15% off all services & products', 'Unlimited sauna access', '1 complimentary massage per month'] },
        { id: 'MEM-003', name: 'Platinum Oasis', price: 450, durationMonths: 12, benefits: ['20% off everything', 'Unlimited sauna & steam room', '2 complimentary massages per month', 'Guest pass eligibility'] },
    ],
    membershipUsages: [
      { id: 'MU-001', customerId: 'CUST-001', date: new Date().toISOString(), serviceDescription: 'Monthly free sauna session', therapistId: 'EMP-002', room: '3', durationHours: 1 },
    ],
    invoices: [],
    appointments: [
      { id: 'APT-001', customerId: 'CUST-001', serviceId: 'SERV-001', employeeId: 'EMP-001', date: new Date().toISOString().split('T')[0], time: '10:00', status: 'Scheduled', room: 'ROOM-001', therapistNotes: null, aftercareInstructions: null },
      { id: 'APT-002', customerId: 'CUST-002', serviceId: 'SERV-002', employeeId: 'EMP-001', date: new Date().toISOString().split('T')[0], time: '11:30', status: 'Confirmed', room: 'ROOM-002', therapistNotes: null, aftercareInstructions: null },
      { id: 'APT-003', customerId: 'CUST-003', serviceId: 'SERV-003', employeeId: 'EMP-001', date: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0], time: '14:00', status: 'Scheduled', room: 'ROOM-001', therapistNotes: null, aftercareInstructions: null },
    ],
    expenses: [
        { id: 'EXP-001', description: 'Monthly rent for premises', payee: 'City Properties Inc.', amount: 2500, date: new Date().toISOString(), category: 'Rent' },
        { id: 'EXP-002', description: 'Restock of essential oils', payee: 'Spa Essentials Co.', amount: 500, date: new Date().toISOString(), category: 'Supplies' }
    ],
    settings: {
        vatRate: 5, // 5%
        companyDetails: {
          spaName: 'Zenith Spa',
          logo: null,
          addressLine1: '123 Wellness Ave',
          addressLine2: 'Suite 100',
          city: 'Serenity City',
          state: 'CA',
          zipCode: '90210',
          phone: '(555) 123-4567',
          email: 'info@zenithspa.com',
          businessHours: defaultBusinessHours,
          holidays: [],
          gstin: 'GSTIN123456789',
          taxRegistrationNumber: 'TRN987654321',
          businessLicenseNumber: 'BLN112233',
          digitalSignatureImage: null,
          primaryBrandColor: '#2C7A7B',
        },
        userProfile: {
          userName: 'Admin User',
          userEmail: 'admin@zenithspa.com',
          userPhone: '555-111-2222',
          userRoles: ['Admin'],
          loginHistory: [
            { date: new Date().toISOString(), ipAddress: '192.168.1.1' },
          ],
        },
        userRoleManagement: {
          users: [
            { id: 'U-001', name: 'Admin User', email: 'admin@zenithspa.com', role: 'Admin', isActive: true },
            { id: 'U-002', name: 'Manager Doe', email: 'manager@zenithspa.com', role: 'Manager', isActive: true },
          ],
          roles: [
            { id: 'R-001', name: 'Admin', permissions: { dashboard: 'read', billing: 'write', appointments: 'write', customers: 'write', services: 'write', employees: 'write', memberships: 'write', expenses: 'write', reports: 'read', settings: 'write' } },
            { id: 'R-002', name: 'Manager', permissions: { dashboard: 'read', billing: 'write', appointments: 'write', customers: 'write', services: 'read', employees: 'read', memberships: 'read', expenses: 'write', reports: 'read', settings: 'read' } },
            { id: 'R-003', name: 'Receptionist', permissions: { dashboard: 'read', billing: 'write', appointments: 'write', customers: 'write', services: 'read', employees: 'read', memberships: 'read', expenses: 'none', reports: 'none', settings: 'none' } },
            { id: 'R-004', name: 'Therapist', permissions: { dashboard: 'read', billing: 'none', appointments: 'read', customers: 'read', services: 'read', employees: 'read', memberships: 'none', expenses: 'none', reports: 'none', settings: 'none' } },
          ],
          passwordResetEnabled: true,
          twoFactorAuthEnabled: false,
        },
        generalApp: {
          defaultCurrencySymbol: '₹',
          timeZone: 'America/Los_Angeles',
          language: 'English',
          appointmentDefaultDurationMinutes: 60,
          invoicePrefix: 'INV-',
          nextInvoiceNumber: 1001,
          enableGlobalNotifications: true,
          rooms: initialRooms, // Initial rooms
        },
        thermalPrint: defaultThermalPrintSettings,
        barcode: {
          barcodeFormat: 'CODE128',
          defaultLabelSize: 'medium',
          productBarcodes: [],
        },
        signaturesNotesLegal: {
          defaultInvoiceSignature: null,
          enableMandatoryServiceNotes: false,
          defaultServiceNotes: 'Client felt relaxed and happy with the service.',
          defaultTherapistNotes: 'Therapist provided excellent care and recommended follow-up.',
          defaultTermsAndConditions: 'All sales are final. Appointments cancelled within 24 hours may incur a fee.',
          defaultConsentFormTemplate: null,
          requireDigitalSignatureOnConsent: false,
        },
        automation: {
          appointmentConfirmation: { ...defaultReminderConfig, messageTemplate: 'Hi {customerName}, your {serviceName} is confirmed for {date} at {time}. See you soon!' },
          preArrivalReminder: { ...defaultReminderConfig, timing: '2 hours before', messageTemplate: 'Just a friendly reminder about your upcoming appointment at Zenith Spa in 2 hours!' },
          followUpMessage: { ...defaultReminderConfig, enabled: false, timing: '1 day after', messageTemplate: 'Thank you for visiting Zenith Spa! We hope you enjoyed your service. Book again soon!' },
          paymentDueNotification: { ...defaultReminderConfig, enabled: false, timing: '1 day after', messageTemplate: 'A payment is due for your recent service. Please settle at your earliest convenience.' },
          birthdayWishes: { ...defaultReminderConfig, enabled: true, timing: 'On their birthday', messageTemplate: 'Happy Birthday, {customerName}! Enjoy a special treat from Zenith Spa on us!' },
          anniversaryWishes: { ...defaultReminderConfig, enabled: false, timing: 'On their anniversary', messageTemplate: 'Happy Anniversary, {customerName}! Thank you for being a loyal Zenith Spa customer.' },
          aiMarketingSmsPrompt: '',
          onlineBookingEnabled: false,
        },
        banksPayment: {
          bankAccounts: [
            { id: 'BA-001', bankName: 'First National Bank', accountName: 'Zenith Spa Operations', accountNumber: '123456789', ifscCode: 'FNB0000001', branchName: 'Main Branch' }
          ],
          autoBankSelectionEnabled: true,
          swipeWalletBalance: 0,
          swipeWalletTransactions: [],
        },
        integrations: {
          tallyIntegration: { id: 'TI-001', name: 'Tally', enabled: false, autoExportFinancialData: false },
          neExtensions: { description: 'Plugin for advanced analytics and additional add-ons.', marketplaceLink: 'https://zenithspa.ne/marketplace' },
          shopifyIntegration: { id: 'SI-001', name: 'Shopify', enabled: false, storeUrl: '', productSyncEnabled: false, orderTrackingEnabled: false },
          apiAndWebhooks: { apiKey: 'ZENITH_API_KEY_PLACEHOLDER', webhooks: [] },
          whatsappIntegration: { id: 'WI-001', name: 'WhatsApp', enabled: false, defaultTemplates: 'Hi {customerName}, your appointment is confirmed.' },
          paymentGatewayIntegration: {
            razorpay: { id: 'PG-RZ-001', name: 'Razorpay', enabled: false },
            stripe: { id: 'PG-ST-001', name: 'Stripe', enabled: false },
            cashfree: { id: 'PG-CF-001', name: 'Cashfree', enabled: false },
            paytm: { id: 'PG-PT-001', name: 'Paytm', enabled: false },
            phonepe: { id: 'PG-PP-001', name: 'PhonePe', enabled: false },
            onlineDepositsEnabled: false,
            autoPaymentMatchingEnabled: false,
          },
          googleCalendarIntegration: { id: 'GCI-001', name: 'Google Calendar', enabled: false },
          googleAnalyticsIntegration: { id: 'GAI-001', name: 'Google Analytics', enabled: false },
          emailSmtpIntegration: { id: 'ESI-001', name: 'Email SMTP', enabled: false },
        },
        socialLinks: {
          instagramUrl: 'https://instagram.com/zenithspa',
          facebookUrl: 'https://facebook.com/zenithspa',
          whatsappLink: 'https://wa.me/1234567890',
          websiteUrl: 'https://www.zenithspa.com',
          autoAttachOnInvoiceFooter: true,
          autoAttachOnSmsWhatsapp: false,
        },
    },
};

const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [customers, setCustomers] = useState<Customer[]>(initialData.customers);
  const [services, setServices] = useState<Service[]>(initialData.services);
  const [employees, setEmployees] = useState<Employee[]>(initialData.employees);
  const [invoices, setInvoices] = useState<Invoice[]>(initialData.invoices);
  const [appointments, setAppointments] = useState<Appointment[]>(initialData.appointments);
  const [expenses, setExpenses] = useState<Expense[]>(initialData.expenses);
  const [settings, setSettings] = useState<AppSettings>(initialData.settings);
  const [memberships, setMemberships] = useState<Membership[]>(initialData.memberships);
  const [membershipUsages, setMembershipUsages] = useState<MembershipUsage[]>(initialData.membershipUsages);


  // Memoized values for stability
  const memoizedSettings = useMemo(() => settings, [settings]);

  const addInvoice = useCallback((invoice: Omit<Invoice, 'id'>): Invoice => {
    setSettings(prevSettings => ({
      ...prevSettings,
      generalApp: {
        ...prevSettings.generalApp,
        nextInvoiceNumber: prevSettings.generalApp.nextInvoiceNumber + 1,
      },
    }));
    const newInvoice: Invoice = {
      ...invoice,
      id: `${settings.generalApp.invoicePrefix}${settings.generalApp.nextInvoiceNumber}`,
      date: new Date().toISOString(),
    };
    setInvoices(prev => [...prev, newInvoice]);
    return newInvoice;
  }, [setInvoices, setSettings, settings.generalApp.invoicePrefix, settings.generalApp.nextInvoiceNumber]);


  const addCustomer = useCallback((customer: Omit<Customer, 'id' | 'loyaltyPoints'>): Customer => {
    const newCustomer: Customer = {
      ...customer,
      id: `CUST-${Date.now()}`,
      loyaltyPoints: 0,
      isMember: customer.isMember || false, // Ensure isMember is set
      email: customer.email || '',
      dob: customer.dob || null,
      gender: customer.gender || '',
      notes: customer.notes || '',
      medicalHistory: customer.medicalHistory || '',
      photos: customer.photos || [],
      referralSource: customer.referralSource || '',
    };
    setCustomers(prev => [...prev, newCustomer]);
    return newCustomer;
  }, [setCustomers]);

  const updateCustomer = useCallback((updatedCustomer: Customer) => {
    setCustomers(prev => prev.map(cust => cust.id === updatedCustomer.id ? updatedCustomer : cust));
  }, [setCustomers]);

  const addService = useCallback((service: Omit<Service, 'id'>): Service => {
    const newService: Service = {
      ...service,
      id: `${service.type.toUpperCase()}-${Date.now()}`,
      // Ensure specific fields are correctly set or undefined based on type
      stock: service.type === 'product' ? (service.stock || 0) : undefined,
      packageItems: service.type === 'package' ? (service.packageItems || []) : undefined,
      defaultDurationMinutes: service.type === 'service' ? (service.defaultDurationMinutes || settings.generalApp.appointmentDefaultDurationMinutes) : undefined,
    };
    setServices(prev => [...prev, newService]);
    return newService;
  }, [setServices, settings.generalApp.appointmentDefaultDurationMinutes]);

  const addMembershipUsage = useCallback((usage: Omit<MembershipUsage, 'id'>) => {
    const newUsage: MembershipUsage = {
      ...usage,
      id: `MU-${Date.now()}`,
      date: new Date().toISOString(),
    };
    setMembershipUsages(prev => [...prev, newUsage]);
  }, [setMembershipUsages]);

  const updateEmployee = useCallback((updatedEmployee: Employee) => {
    setEmployees(prev => prev.map(emp => emp.id === updatedEmployee.id ? updatedEmployee : emp));
  }, [setEmployees]);

  const markEmployeeAttendance = useCallback((employeeId: string, status: EmployeeAttendance['status'], checkInTime?: string, checkOutTime?: string) => {
    setEmployees(prevEmployees => prevEmployees.map(employee => {
      if (employee.id === employeeId) {
        const today = new Date().toISOString().split('T')[0];
        const existingRecordIndex = employee.attendanceRecords.findIndex(record => record.date === today);

        if (existingRecordIndex !== -1) {
          // Update existing record
          const updatedRecords = [...employee.attendanceRecords];
          updatedRecords[existingRecordIndex] = {
            ...updatedRecords[existingRecordIndex],
            status,
            checkInTime: checkInTime || updatedRecords[existingRecordIndex].checkInTime,
            checkOutTime: checkOutTime || updatedRecords[existingRecordIndex].checkOutTime,
          };
          return { ...employee, attendanceRecords: updatedRecords };
        } else {
          // Add new record
          return {
            ...employee,
            attendanceRecords: [...employee.attendanceRecords, { date: today, status, checkInTime, checkOutTime }],
          };
        }
      }
      return employee;
    }));
  }, [setEmployees]);

  const applyEmployeeLeave = useCallback((employeeId: string, leaveApplication: Omit<EmployeeLeaveApplication, 'id' | 'status'>) => {
    setEmployees(prevEmployees => prevEmployees.map(employee => {
      if (employee.id === employeeId) {
        const leaveId = `LEAVE-${Date.now()}`;
        const newApplication: EmployeeLeaveApplication = { ...leaveApplication, id: leaveId, status: 'Pending' };
        // Deduct from leave balance (conceptual, usually done on approval)
        const updatedLeaveBalance = { ...employee.leaveBalance };
        if (newApplication.type.toLowerCase() in updatedLeaveBalance) {
          // For simplicity, directly deducting. In a real app, this would be more complex (e.g., pending deductions)
          // updatedLeaveBalance[newApplication.type.toLowerCase()] -= (new Date(newApplication.endDate).getDate() - new Date(newApplication.startDate).getDate() + 1);
        }

        return {
          ...employee,
          leaveApplications: [...employee.leaveApplications, newApplication],
          leaveBalance: updatedLeaveBalance,
        };
      }
      return employee;
    }));
  }, [setEmployees]);

  const updateAppointment = useCallback((updatedAppointment: Appointment) => {
    setAppointments(prev => prev.map(apt => apt.id === updatedAppointment.id ? updatedAppointment : apt));
  }, [setAppointments]);

  const cancelAppointment = useCallback((appointmentId: string, reason: string = 'Cancelled by customer') => {
    setAppointments(prev => prev.map(apt => apt.id === appointmentId ? { ...apt, status: 'Cancelled', therapistNotes: `Cancelled: ${reason}` } : apt));
  }, [setAppointments]);

  const blockTimeSlot = useCallback((employeeId: string | null, roomId: string | null, date: string, startTime: string, endTime: string, reason: string) => {
    const newBlockedSlot: Appointment = {
      id: `BLOCKED-${Date.now()}`,
      customerId: 'N/A', // Special ID for blocked slots
      serviceId: 'N/A', // Special ID
      employeeId: employeeId || 'N/A',
      date: date,
      time: startTime,
      status: 'Blocked',
      room: roomId,
      therapistNotes: `Blocked Slot: ${reason} (End: ${endTime})`,
      aftercareInstructions: null,
    };
    setAppointments(prev => [...prev, newBlockedSlot]);
    alert(`Time slot blocked from ${startTime} to ${endTime} on ${date} for ${employeeId || 'N/A'} in room ${roomId || 'N/A'}.`);
  }, [setAppointments]);

  const contextValue = useMemo(() => ({
    customers, setCustomers,
    services, setServices,
    employees, setEmployees,
    invoices, setInvoices,
    appointments, setAppointments,
    expenses, setExpenses,
    settings: memoizedSettings, setSettings,
    memberships, setMemberships,
    membershipUsages, setMembershipUsages,
    addInvoice,
    addCustomer,
    updateCustomer,
    addService,
    addMembershipUsage,
    updateEmployee,
    markEmployeeAttendance,
    applyEmployeeLeave,
    updateAppointment,
    cancelAppointment,
    blockTimeSlot,
  }), [
    customers, setCustomers,
    services, setServices,
    employees, setEmployees,
    invoices, setInvoices,
    appointments, setAppointments,
    expenses, setExpenses,
    memoizedSettings, setSettings,
    memberships, setMemberships,
    membershipUsages, setMembershipUsages,
    addInvoice,
    addCustomer,
    updateCustomer,
    addService,
    addMembershipUsage,
    updateEmployee,
    markEmployeeAttendance,
    applyEmployeeLeave,
    updateAppointment,
    cancelAppointment,
    blockTimeSlot,
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}

export { AppProvider, useAppContext };