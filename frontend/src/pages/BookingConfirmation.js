import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

const formatDateTime = (dt) => new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true
});

const BookingConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { booking, payment, schedule } = location.state || {};

  if (!booking) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div style={{ fontSize: '4rem' }}>❌</div>
            <h3>Booking information not found</h3>
            <button className="btn btn-primary mt-2" onClick={() => navigate('/my-bookings')}>
              View My Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  const seats = booking.seats || [];
  const qrData = JSON.stringify({
    booking_id: booking.booking_id,
    passenger: booking.passenger_name,
    seats: seats.map(s => s.seat_number),
    total: booking.total_fare,
  });

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: '620px' }}>
        {/* Success Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #16a34a, #22c55e)',
          color: 'white', borderRadius: 16, padding: '2rem',
          textAlign: 'center', marginBottom: '1.5rem'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🎉</div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Booking Confirmed!</h1>
          <p style={{ opacity: 0.9 }}>Your ticket has been booked successfully</p>
        </div>

        {/* Ticket */}
        <div className="ticket">
          <div className="ticket-header">
            <h2>🚌 BusGo Ticket</h2>
            <p style={{ opacity: 0.85, fontSize: '0.9rem', marginTop: '0.3rem' }}>
              Booking ID: {booking.booking_id}
            </p>
            <span className="ticket-status status-confirmed" style={{ marginTop: '0.5rem', display: 'inline-block' }}>
              ✓ CONFIRMED
            </span>
          </div>

          <div className="ticket-body">
            {schedule && (
              <>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
                    <div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                        {schedule.source_city || schedule.route_detail?.source_city_name}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                        {formatDateTime(schedule.departure_time)}
                      </div>
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '1.5rem' }}>→</div>
                    <div>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>
                        {schedule.destination_city || schedule.route_detail?.destination_city_name}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                        {formatDateTime(schedule.arrival_time)}
                      </div>
                    </div>
                  </div>
                </div>
                <hr className="ticket-divider" />
              </>
            )}

            <div className="ticket-row">
              <span className="ticket-label">Passenger Name</span>
              <span className="ticket-value">{booking.passenger_name}</span>
            </div>
            <div className="ticket-row">
              <span className="ticket-label">Email</span>
              <span className="ticket-value">{booking.passenger_email}</span>
            </div>
            <div className="ticket-row">
              <span className="ticket-label">Phone</span>
              <span className="ticket-value">{booking.passenger_phone}</span>
            </div>

            <hr className="ticket-divider" />

            <div className="ticket-row">
              <span className="ticket-label">Seat(s)</span>
              <span className="ticket-value">{seats.map(s => s.seat_number).join(', ')}</span>
            </div>
            <div className="ticket-row">
              <span className="ticket-label">Total Fare</span>
              <span className="ticket-value" style={{ color: '#1e40af', fontSize: '1.1rem' }}>
                ₹{booking.total_fare}
              </span>
            </div>

            {payment && (
              <>
                <hr className="ticket-divider" />
                <div className="ticket-row">
                  <span className="ticket-label">Payment Method</span>
                  <span className="ticket-value">{payment.payment_method_display || payment.payment_method}</span>
                </div>
                <div className="ticket-row">
                  <span className="ticket-label">Transaction ID</span>
                  <span className="ticket-value" style={{ fontSize: '0.85rem' }}>{payment.transaction_id}</span>
                </div>
              </>
            )}

            {/* QR Code */}
            <div className="ticket-qr">
              <p className="text-muted mb-1" style={{ fontSize: '0.85rem' }}>Scan to verify ticket</p>
              <QRCodeSVG value={qrData} size={160} level="M" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <Link to="/my-bookings" className="btn btn-primary" style={{ flex: 1, textAlign: 'center' }}>
            View All Bookings
          </Link>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => window.print()}>
            🖨️ Print Ticket
          </button>
        </div>
        <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
          <Link to="/" className="btn btn-secondary btn-sm">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;