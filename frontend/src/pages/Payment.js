import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { initiatePayment, getBooking } from '../api/bookings';
import toast from 'react-hot-toast';

const formatTime = (dt) => new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

const PAYMENT_METHODS = [
  { value: 'upi', label: '📱 UPI', desc: 'Pay using any UPI app' },
  { value: 'card', label: '💳 Credit/Debit Card', desc: 'Visa, Mastercard, RuPay' },
  { value: 'wallet', label: '👛 Wallet', desc: 'Paytm, PhonePe, etc.' },
  { value: 'net_banking', label: '🏦 Net Banking', desc: 'All major banks' },
  { value: 'mock', label: '🧪 Test Payment', desc: 'For testing purposes' },
];

const Payment = () => {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const [schedule, setSchedule] = useState(location.state?.schedule || null);
  const [loadingBooking, setLoadingBooking] = useState(!location.state?.booking);

  const [paymentMethod, setPaymentMethod] = useState('mock');
  const [processing, setProcessing] = useState(false);
  const [upiId, setUpiId] = useState('');

  // Fallback: fetch booking from API if navigated directly (e.g. page refresh)
  useEffect(() => {
    if (!booking && bookingId) {
      setLoadingBooking(true);
      getBooking(bookingId)
        .then(data => {
          setBooking(data);
          // Build a schedule-like object from schedule_info for display
          if (data.schedule_info) {
            setSchedule({
              source_city: data.schedule_info.source,
              destination_city: data.schedule_info.destination,
              departure_time: data.schedule_info.departure_time,
              arrival_time: data.schedule_info.arrival_time,
              bus_name: data.schedule_info.bus_name,
              fare: data.schedule_info.fare,
            });
          }
        })
        .catch(() => toast.error('Failed to load booking details'))
        .finally(() => setLoadingBooking(false));
    }
  }, [bookingId, booking]);

  if (loadingBooking) {
    return <div className="loading">Loading booking details...</div>;
  }

  if (!booking) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <h3>Booking not found</h3>
            <p className="text-muted">This booking may not exist or you may not have access.</p>
            <button className="btn btn-primary mt-2" onClick={() => navigate('/')}>Go Home</button>
          </div>
        </div>
      </div>
    );
  }

  // Don't allow payment for already-confirmed or cancelled bookings
  if (booking.status === 'confirmed') {
    navigate(`/booking/${bookingId}/confirmation`, { state: { booking, schedule }, replace: true });
    return null;
  }
  if (['cancelled', 'refunded'].includes(booking.status)) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <h3>Booking is {booking.status}</h3>
            <button className="btn btn-primary mt-2" onClick={() => navigate('/bookings')}>My Bookings</button>
          </div>
        </div>
      </div>
    );
  }

  const handlePay = async () => {
    setProcessing(true);
    try {
      const result = await initiatePayment({
        booking: booking.id,
        payment_method: paymentMethod,
        payment_details: paymentMethod === 'upi' ? { upi_id: upiId } : {},
      });

      if (result.status === 'success') {
        toast.success('Payment successful! 🎉');
        navigate(`/booking/${bookingId}/confirmation`, {
          state: { booking: { ...booking, status: 'confirmed' }, payment: result.payment, schedule }
        });
      } else {
        toast.error('Payment failed. Please try again.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Payment failed.';
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  const seats = booking.seats || [];

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: '760px' }}>
        <h1 className="page-title">Complete Payment</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', alignItems: 'start' }}>
          {/* Payment Methods */}
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '1.5rem' }}>Select Payment Method</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {PAYMENT_METHODS.map(m => (
                <label
                  key={m.value}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    padding: '1rem', border: `2px solid ${paymentMethod === m.value ? '#1e40af' : '#e2e8f0'}`,
                    borderRadius: '10px', cursor: 'pointer',
                    background: paymentMethod === m.value ? '#eff6ff' : 'white',
                    transition: 'all 0.15s'
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={m.value}
                    checked={paymentMethod === m.value}
                    onChange={() => setPaymentMethod(m.value)}
                    style={{ accentColor: '#1e40af' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700 }}>{m.label}</div>
                    <div className="text-muted" style={{ fontSize: '0.85rem' }}>{m.desc}</div>
                  </div>
                </label>
              ))}
            </div>

            {paymentMethod === 'upi' && (
              <div className="form-group mt-2">
                <label className="form-label">UPI ID</label>
                <input className="form-control" placeholder="yourname@upi"
                  value={upiId} onChange={e => setUpiId(e.target.value)} />
              </div>
            )}

            {paymentMethod === 'mock' && (
              <div className="alert alert-info mt-2">
                ℹ️ This is a mock payment for testing. No real money will be charged.
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div>
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Order Summary</h3>

              {schedule && (
                <div style={{ background: '#f8fafc', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {schedule.source_city || schedule.route_detail?.source_city_name} →{' '}
                    {schedule.destination_city || schedule.route_detail?.destination_city_name}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                    {formatTime(schedule.departure_time)}
                  </div>
                </div>
              )}

              <div className="ticket-row">
                <span className="ticket-label">Passenger</span>
                <span className="ticket-value" style={{ fontSize: '0.9rem' }}>{booking.passenger_name}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Seats</span>
                <span className="ticket-value">{seats.map(s => s.seat_number).join(', ')}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Seats Count</span>
                <span className="ticket-value">{seats.length}</span>
              </div>
              <hr className="ticket-divider" />
              <div className="ticket-row">
                <span style={{ fontWeight: 700 }}>Total Amount</span>
                <span style={{ fontWeight: 800, fontSize: '1.4rem', color: '#1e40af' }}>
                  ₹{booking.total_fare}
                </span>
              </div>

              <button
                className="btn btn-success btn-full btn-lg mt-2"
                onClick={handlePay}
                disabled={processing}
              >
                {processing ? '⏳ Processing...' : `Pay ₹${booking.total_fare}`}
              </button>

              <button
                className="btn btn-secondary btn-full mt-1"
                onClick={() => navigate(-1)}
                disabled={processing}
              >
                ← Go Back
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;