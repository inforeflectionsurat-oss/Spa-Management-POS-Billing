import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { InvoiceItem, Customer, Invoice, Employee } from '../types';
import { PlusCircle, Trash2, X, CreditCard, Landmark, Smartphone, DollarSign, Plus, FileDown, MessageSquare } from 'lucide-react';
import ThermalReceipt from '../components/ThermalReceipt';

type SellableItem = {
    id: string;
    name: string;
    price: number;
    type: 'service' | 'product' | 'package' | 'membership';
    stock?: number;
};

type CartItemType = {
    serviceId: string;
    employeeId: string; // Employee who performed the service
    price: number;
    name: string;
    type: 'service' | 'product' | 'package' | 'membership';
};


// Define Child Components outside ParentComponent
const ServiceItem: React.FC<{ item: SellableItem; onAdd: () => void; defaultCurrencySymbol: string; }> = ({ item, onAdd, defaultCurrencySymbol }) => {
    const typeLabels: Record<SellableItem['type'], string> = {
        service: 'Service',
        product: 'Product',
        package: 'Package',
        membership: 'Membership'
    };
    return (
        <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer" onClick={onAdd}>
            <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{typeLabels[item.type]}</p>
            </div>
            <div className="flex items-center space-x-4">
                <span className="font-bold text-teal-500">{defaultCurrencySymbol}{item.price.toFixed(2)}</span>
                <PlusCircle className="text-green-500" />
            </div>
        </div>
    );
};

const CartItem: React.FC<{ item: CartItemType; onRemove: () => void; onAssignEmployee: (employeeId: string) => void; employees: Employee[]; defaultCurrencySymbol: string; }> = ({ item, onRemove, onAssignEmployee, employees, defaultCurrencySymbol }) => (
    <div className="p-3 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
        <div className="flex justify-between items-start">
            <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm font-bold text-teal-500">{defaultCurrencySymbol}{item.price.toFixed(2)}</p>
            </div>
            <button onClick={onRemove} className="text-red-500 hover:text-red-700">
                <Trash2 size={20} />
            </button>
        </div>
        {item.type === 'service' && (
            <select
                value={item.employeeId}
                onChange={(e) => onAssignEmployee(e.target.value)}
                className="mt-2 w-full p-2 bg-gray-50 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md"
            >
                <option value="">Assign Employee</option>
                {employees.filter(e => e.employmentType === 'commission').map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
        )}
    </div>
);

const PaymentModal: React.FC<{ total: number; onSelectPayment: (method: Invoice['paymentMode']) => void; onClose: () => void; defaultCurrencySymbol: string; }> = ({ total, onSelectPayment, onClose, defaultCurrencySymbol }) => {
    const paymentOptions: { method: Invoice['paymentMode']; label: string; icon: React.ElementType }[] = [
        { method: 'cash', label: 'Cash', icon: DollarSign },
        { method: 'card', label: 'Card', icon: CreditCard },
        { method: 'upi', label: 'UPI', icon: Smartphone },
        { method: 'credit', label: 'Credit', icon: Landmark }
    ];

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-sm shadow-xl relative">
                <button onClick={onClose} className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
                    <X size={24} />
                </button>
                <h3 className="text-2xl font-bold mb-2 text-center">Complete Payment</h3>
                <p className="text-center text-gray-600 dark:text-gray-400 mb-6">Total Amount Due:</p>
                <p className="text-4xl font-bold text-teal-500 text-center mb-8">{defaultCurrencySymbol}{total.toFixed(2)}</p>
                
                <div className="grid grid-cols-2 gap-4">
                    {paymentOptions.map(({ method, label, icon: Icon }) => (
                        <button key={method} onClick={() => onSelectPayment(method)} className="flex flex-col items-center justify-center p-4 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-800 transition-colors">
                            <Icon size={32} className="mb-2 text-teal-600 dark:text-teal-400" />
                            <span className="font-semibold">{label}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};


const Billing: React.FC = () => {
  const { services, employees, customers, settings, addInvoice, setCustomers, addCustomer, memberships } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItemType[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('guest');
  const [discount, setDiscount] = useState(0);
  const [invoiceToPrint, setInvoiceToPrint] = useState<Invoice | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  // Fix: Initialize newCustomer with all required Customer fields
  const [newCustomer, setNewCustomer] = useState<Omit<Customer, 'id' | 'loyaltyPoints'>>({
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
  const [customerSearch, setCustomerSearch] = useState('');

  const { defaultCurrencySymbol, isTaxInclusive } = settings.generalApp;

  const sellableItems = useMemo<SellableItem[]>(() => {
    const allItems: SellableItem[] = [
        ...services.filter(s => s.isActive), // Only show active services/products
        ...memberships.map(m => ({
            id: m.id,
            name: m.name,
            price: m.price,
            type: 'membership' as const,
        }))
    ];
    return allItems.filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [services, memberships, searchTerm]);

  
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return [];
    const searchLower = customerSearch.toLowerCase();
    
    const results = customers.filter(c =>
        c.name.toLowerCase().includes(searchLower) ||
        c.phone.includes(customerSearch) ||
        String(c.loyaltyPoints).includes(customerSearch)
    );

    return results.slice(0, 5);
  }, [customerSearch, customers]);
    
  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  const isGuest = selectedCustomerId === 'guest';
  const selectedCustomer = useMemo(() => isGuest ? null : customers.find(c => c.id === selectedCustomerId), [customers, selectedCustomerId, isGuest]);
  const isMemberDiscountApplied = !isGuest && !!selectedCustomer && selectedCustomer.isMember;

  useEffect(() => {
    if (isMemberDiscountApplied) {
      const memberDiscount = subtotal * 0.10; // 10% discount for members
      setDiscount(memberDiscount);
    } else if (isGuest || !selectedCustomer?.isMember) {
      setDiscount(0);
    }
  }, [isMemberDiscountApplied, subtotal, isGuest, selectedCustomer]);

  // Handle printing once invoiceToPrint is set
  useEffect(() => {
    if (invoiceToPrint) {
      const printReceipt = () => {
        const printableContent = document.querySelector('.printable-receipt');
        if (printableContent) {
          const originalBody = document.body.innerHTML;
          // Temporarily set body to only the receipt for printing
          document.body.innerHTML = printableContent.innerHTML;
          window.print();
          // Restore original body content
          document.body.innerHTML = originalBody;
          // Re-mount the React app after printing (optional, but good practice if the UI completely disappears)
          // This requires some advanced state management if the root element is directly manipulated.
          // For simplicity here, we assume the React app re-renders correctly or will be reloaded.
        } else {
          window.print(); // Fallback if printable-receipt is not found
        }
      };

      // Small delay to ensure modal is rendered before printing
      const timer = setTimeout(printReceipt, 100);
      return () => clearTimeout(timer);
    }
  }, [invoiceToPrint]);


  const addToCart = useCallback((item: SellableItem) => {
    if (item.type === 'membership') {
        if (cart.some(cartItem => cartItem.type === 'membership')) {
            alert('Only one membership can be purchased per transaction.');
            return;
        }
        if (isGuest) {
            alert('Please select a customer before adding a membership to the cart.');
            return;
        }
    }

    // Check stock for products
    if (item.type === 'product') {
        const productInServices = services.find(s => s.id === item.id);
        if (productInServices && typeof productInServices.stock === 'number' && productInServices.stock <= 0) {
            alert(`"${item.name}" is out of stock.`);
            return;
        }
    }

    const newItem: CartItemType = {
        serviceId: item.id,
        employeeId: '',
        price: item.price,
        name: item.name,
        type: item.type,
    };
    setCart(prevCart => [...prevCart, newItem]);
  }, [cart, isGuest, services]);

  const removeFromCart = useCallback((index: number) => {
    setCart(prevCart => prevCart.filter((_, i) => i !== index));
  }, []);
  
  const assignEmployeeToCartItem = useCallback((index: number, employeeId: string) => {
    setCart(prevCart => {
      const newCart = [...prevCart];
      if (newCart[index]) {
        newCart[index].employeeId = employeeId;
      }
      return newCart;
    });
  }, []);

  const handleInitiatePayment = useCallback(() => {
     if (cart.length === 0) {
      alert("Cart is empty.");
      return;
    }
    
    const unassignedService = cart.find(item => item.type === 'service' && !item.employeeId);
    if (unassignedService) {
        alert(`Please assign an employee to ${unassignedService.name}.`);
        return;
    }
    
    setShowPaymentModal(true);
  }, [cart]);

  const handleAddCustomer = useCallback(() => {
    if (!newCustomer.name || !newCustomer.phone) {
        alert('Name and Phone are required.');
        return;
    }
    const createdCustomer = addCustomer(newCustomer);
    setShowAddCustomerModal(false);
    // Fix: Reset newCustomer to its initial state after adding
    setNewCustomer({
      name: '', phone: '', email: '', dob: null, gender: '', notes: '', medicalHistory: '', photos: [], referralSource: '', isMember: false,
    });
    setSelectedCustomerId(createdCustomer.id);
  }, [addCustomer, newCustomer]);

  const calculateInvoiceTotals = useCallback((cartItems: CartItemType[], currentDiscount: number) => {
    const rawSubtotal = cartItems.reduce((sum, item) => sum + item.price, 0);
    const taxableAmount = rawSubtotal - currentDiscount;
    const effectiveTaxRate = settings.vatRate / 100;
  
    let calculatedTaxAmount = 0;
    let finalTotal = 0;
  
    if (isTaxInclusive) {
      // If prices are tax inclusive, tax needs to be extracted from the total
      calculatedTaxAmount = taxableAmount * effectiveTaxRate / (1 + effectiveTaxRate);
      finalTotal = taxableAmount; // Total is already inclusive of tax
    } else {
      // If prices are tax exclusive, tax is added to the subtotal (after discount)
      calculatedTaxAmount = taxableAmount * effectiveTaxRate;
      finalTotal = taxableAmount + calculatedTaxAmount;
    }
  
    return {
      subtotal: rawSubtotal,
      taxAmount: calculatedTaxAmount,
      total: finalTotal,
    };
  }, [settings.vatRate, isTaxInclusive]);
  

  const handleCreateInvoice = useCallback((paymentMode: Invoice['paymentMode']) => {
    setShowPaymentModal(false);
    
    const customer = selectedCustomer;
    const customerName = customer ? customer.name : 'Guest Customer';
    const customerIdForInvoice = customer ? customer.id : null;

    const { subtotal, taxAmount, total } = calculateInvoiceTotals(cart, discount);
    
    if (customer && total > 0) {
      const pointsToAdd = Math.floor(total / 10);
      let updatedCustomer: Customer = { ...customer, loyaltyPoints: customer.loyaltyPoints + pointsToAdd };
      
      const membershipInCart = cart.find(item => item.type === 'membership');
      if (membershipInCart) {
          const membershipPlan = memberships.find(m => m.id === membershipInCart.serviceId);
          if (membershipPlan) {
              const expiryDate = new Date();
              expiryDate.setMonth(expiryDate.getMonth() + membershipPlan.durationMonths);
              const membershipNumber = `ZNTH-${customer.id.slice(-3)}${Math.floor(Math.random() * 900) + 100}`;
              
              updatedCustomer = {
                  ...updatedCustomer,
                  isMember: true,
                  membershipId: membershipPlan.id,
                  membershipExpiry: expiryDate.toISOString(),
                  membershipNumber: updatedCustomer.membershipNumber || membershipNumber, // Assign new number if they don't have one
              };
              alert(`${customer.name} is now a ${membershipPlan.name} member! Membership #: ${updatedCustomer.membershipNumber}`);
          }
      }
      setCustomers(customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
    }

    const newInvoice = addInvoice({
      customerId: customerIdForInvoice,
      customerName,
      items: cart.map(({ serviceId, employeeId, price }) => ({ serviceId, employeeId, price })),
      subtotal,
      taxAmount,
      discount,
      total,
      date: new Date().toISOString(),
      paymentMode,
    });

    setInvoiceToPrint(newInvoice);

    setCart([]);
    setDiscount(0);
    setSelectedCustomerId('guest');
    setCustomerSearch('');
  }, [addInvoice, cart, customers, discount, memberships, selectedCustomer, setCustomers, calculateInvoiceTotals]);
  
  const handleSelectCustomer = useCallback((customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setCustomerSearch('');
  }, []);
  
  const handleAddNewFromSearch = useCallback(() => {
    // Simple check if it's mostly numbers, could be phone or points
    const isNumeric = /^\d+$/.test(customerSearch.replace(/\s/g, ''));
    setNewCustomer(prev => ({
        ...prev,
        name: !isNumeric ? customerSearch : '',
        phone: isNumeric ? customerSearch : '',
        // Fix: Ensure all other required fields are explicitly set or default
        email: '',
        dob: null,
        gender: '',
        notes: '',
        medicalHistory: '',
        photos: [],
        referralSource: '',
        isMember: false,
    }));
    setShowAddCustomerModal(true);
    setCustomerSearch(''); // Clear search to hide dropdown
  }, [customerSearch]);

  const handleClearCustomer = useCallback(() => {
    if (cart.some(item => item.type === 'membership')) {
        alert('Cannot clear customer when a membership is in the cart.');
        return;
    }
    setSelectedCustomerId('guest');
  }, [cart]);

  const handleCustomerSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomerSearch(e.target.value);
    if (e.target.value === '') {
        setSelectedCustomerId('guest');
    }
  }, []);
  
  const { subtotal: displaySubtotal, taxAmount: displayTaxAmount, total: displayTotal } = calculateInvoiceTotals(cart, discount);

  const handleShareAsPdf = useCallback(() => {
    alert("Generating PDF (Conceptual)");
    // In a real app: use a PDF generation library (e.g., html2canvas + jsPDF)
    // or send invoice data to a backend endpoint for PDF generation.
  }, []);

  const handleShareViaWhatsapp = useCallback(() => {
    alert("Sharing invoice via WhatsApp (Conceptual)");
    // In a real app: integrate with WhatsApp Business API or create a share link.
  }, []);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
        {/* Left: Services List */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md flex flex-col h-[calc(100vh-120px)]">
          <input
            type="text"
            placeholder="Search services, products, or memberships..."
            className="w-full p-2 mb-4 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {sellableItems.map(item => (
              <ServiceItem key={item.id} item={item} onAdd={() => addToCart(item)} defaultCurrencySymbol={defaultCurrencySymbol} />
            ))}
          </div>
        </div>

        {/* Right: Cart and Billing */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md flex flex-col h-[calc(100vh-120px)]">
          <h3 className="text-xl font-bold mb-4 border-b pb-2 dark:border-gray-600">Current Bill</h3>
          
          <div className="mb-4">
            <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Customer</label>
            <div className="flex items-center space-x-2">
                <div className="relative w-full">
                    {selectedCustomerId !== 'guest' && selectedCustomer ? (
                        <div className="flex items-center justify-between w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md">
                            <span>{selectedCustomer.name}</span>
                            <button type="button" onClick={handleClearCustomer} className="text-red-500 hover:text-red-700" aria-label="Clear customer selection">
                                <X size={16}/>
                            </button>
                        </div>
                    ) : (
                        <input
                            type="text"
                            placeholder="Search by name, phone, or points..."
                            value={customerSearch}
                            onChange={handleCustomerSearchChange}
                            className="w-full p-2 bg-gray-50 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md"
                            aria-label="Search for customer"
                        />
                    )}
                    {customerSearch.trim() && (
                      <ul className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-900 border dark:border-gray-600 rounded shadow-lg max-h-80 overflow-y-auto">
                          {filteredCustomers.length > 0 ? (
                              filteredCustomers.map(c => (
                                  <li
                                      key={c.id}
                                      onClick={() => handleSelectCustomer(c)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleSelectCustomer(c)}
                                      className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b dark:border-gray-700 last:border-b-0"
                                      tabIndex={0}
                                  >
                                      <div className="flex justify-between items-center">
                                          <span className="font-semibold">{c.name}</span>
                                          {c.isMember ? (
                                              <span className="text-xs bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 px-2 py-1 rounded-full">Member</span>
                                          ) : (
                                              <span className="text-xs bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">Non-Member</span>
                                          )}
                                      </div>
                                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                          <span>{c.phone}</span>
                                          <span className="mx-2 text-gray-300 dark:text-gray-600">|</span>
                                          <span>Loyalty Points: {c.loyaltyPoints}</span>
                                      </div>
                                  </li>
                              ))
                          ) : (
                              <li
                                  onClick={handleAddNewFromSearch}
                                  className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer text-center text-teal-600 font-semibold flex items-center justify-center"
                              >
                                  <Plus size={16} className="mr-2" />
                                  Add "{customerSearch}" as new customer
                              </li>
                          )}
                      </ul>
                    )}
                </div>
                <button onClick={() => setShowAddCustomerModal(true)} className="bg-teal-500 text-white p-2 rounded-lg hover:bg-teal-600 flex-shrink-0" aria-label="Add new customer">
                    <Plus size={20} />
                </button>
            </div>

            {selectedCustomer && !isGuest && (
                <div className="text-sm my-2 p-2 bg-teal-50 dark:bg-teal-900/50 rounded-md">
                    <p><span className="font-semibold">Loyalty Points:</span> {selectedCustomer.loyaltyPoints}</p>
                    {isMemberDiscountApplied && <p className="font-semibold text-green-500">10% Member Discount Applied!</p>}
                </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {cart.length === 0 ? (
              <p className="text-gray-500 text-center mt-8">Cart is empty</p>
            ) : (
              cart.map((item, index) => (
                <CartItem key={index} item={item} onRemove={() => removeFromCart(index)} onAssignEmployee={(empId) => assignEmployeeToCartItem(index, empId)} employees={employees} defaultCurrencySymbol={defaultCurrencySymbol} />
              ))
            )}
          </div>

          <div className="mt-auto pt-4 border-t dark:border-gray-600">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{defaultCurrencySymbol}{displaySubtotal.toFixed(2)}</span></div>
              <div className="flex justify-between items-center">
                <span>Discount</span>
                <input type="number" 
                      value={discount.toFixed(2)} 
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} 
                      className="w-20 p-1 text-right bg-gray-100 dark:bg-gray-700 rounded-md disabled:bg-gray-200 disabled:dark:bg-gray-800 disabled:cursor-not-allowed"
                      disabled={isMemberDiscountApplied}
                />
              </div>
              <div className="flex justify-between"><span>Tax ({settings.vatRate}%)</span><span>{defaultCurrencySymbol}{displayTaxAmount.toFixed(2)}</span></div>
              <div className="flex justify-between text-lg font-bold text-teal-500"><span>Total</span><span>{defaultCurrencySymbol}{displayTotal.toFixed(2)}</span></div>
            </div>
            <button onClick={handleInitiatePayment} className="w-full mt-4 bg-teal-600 text-white p-3 rounded-lg font-bold hover:bg-teal-700 transition">
              Generate Invoice & Print
            </button>
          </div>
        </div>
      </div>
      {invoiceToPrint && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl relative w-full max-w-sm overflow-hidden flex flex-col items-center">
                <div className="p-6 w-full text-center">
                    <h3 className="text-2xl font-bold text-green-600 mb-2">Invoice Generated!</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-4">Invoice ID: <span className="font-semibold">{invoiceToPrint.id}</span></p>
                    <div className="printable-receipt border-t border-b border-gray-200 dark:border-gray-700 py-4 w-full"> {/* Ensure printable-receipt takes full width here */}
                        <ThermalReceipt invoice={invoiceToPrint} settings={settings} services={services} employees={employees}/>
                    </div>
                    <div className="flex flex-col space-y-3 mt-6 w-full">
                        <button onClick={() => window.print()} className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition">
                            Print Receipt Again
                        </button>
                        <button onClick={handleShareAsPdf} className="w-full bg-indigo-600 text-white p-3 rounded-lg font-bold hover:bg-indigo-700 transition flex items-center justify-center space-x-2">
                            <FileDown size={20} /><span>Share as PDF</span>
                        </button>
                        <button onClick={handleShareViaWhatsapp} className="w-full bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 transition flex items-center justify-center space-x-2">
                            <MessageSquare size={20} /><span>Share via WhatsApp</span>
                        </button>
                        <button onClick={() => setInvoiceToPrint(null)} className="w-full bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg font-bold hover:bg-gray-400 dark:hover:bg-gray-600 transition">
                            Done
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
      {showPaymentModal && (
        <PaymentModal 
            total={displayTotal}
            onClose={() => setShowPaymentModal(false)}
            onSelectPayment={handleCreateInvoice}
            defaultCurrencySymbol={defaultCurrencySymbol}
        />
      )}
      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
                <h3 className="text-xl font-bold mb-4">Add New Customer</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                        <input type="text" placeholder="Full Name" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} className="mt-1 w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                        <input type="text" placeholder="Phone Number" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} className="mt-1 w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                    </div>
                    <label className="flex items-center pt-2">
                        <input type="checkbox" checked={newCustomer.isMember} onChange={(e) => setNewCustomer({ ...newCustomer, isMember: e.target.checked })} className="form-checkbox h-5 w-5 text-teal-600" />
                        <span className="ml-2 text-gray-700 dark:text-gray-300">Is Regular Member?</span>
                    </label>
                </div>
                <div className="mt-6 flex justify-end space-x-4">
                    <button onClick={() => setShowAddCustomerModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-700">Cancel</button>
                    <button onClick={handleAddCustomer} className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">Save & Select</button>
                </div>
            </div>
        </div>
      )}
    </>
  );
};

export default Billing;