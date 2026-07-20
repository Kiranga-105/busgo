import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { getBooking } from '../api/bookings';
import toast from 'react-hot-toast';

const formatDateTime = (dt) => new Date(dt).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true
});

const StatusBadge = ({ status }) => {
  const map = {
    confirmed: 'status-confirmed',
    pending: '',
    cancelled: 'status-cancelled',
  };
  return (
    <span className={`ticket-status ${map[status] || ''}`}
      style={{ background: status === 'pending' ? '#fef9c3' : undefined, color: status === 'pending' ? '#ca8a04' : undefined }}>
      {status.toUpperCase()}
    </span>
  );
};

const TicketView = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBooking(bookingId)
      .then(setBooking)
      .catch(() => {
        toast.error('Ticket not found');
        navigate('/my-bookings');
      })
      .finally(() => setLoading(false));
  }, [bookingId, navigate]);

  if (loading) return <div className="loading">Loading ticket...</div>;
  if (!booking) return null;

  const seats = booking.seats || [];
  const info = booking.schedule_info || {};
  const qrData = JSON.stringify({
    booking_id: booking.booking_id,
    passenger: booking.passenger_name,
    seats: seats.map(s => s.seat_number),
    fare: booking.total_fare,
  });

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: '620px' }}>
        <div className="flex-between mb-3">
          <h1 className="page-title" style={{ margin: 0 }}>Your Ticket</h1>
          <button className="btn btn-outline" onClick={() => window.print()}>🖨️ Print</button>
        </div>

        <div className="ticket">
          <div className="ticket-header">
            <h2>🚌 BusGo Ticket</h2>
            <p style={{ opacity: 0.85, fontSize: '0.9rem', marginTop: '0.3rem' }}>
              {booking.booking_id}
            </p>
            <div style={{ marginTop: '0.5rem' }}>
              <StatusBadge status={booking.status} />
            </div>
          </div>

          <div className="ticket-body">
            {/* Route */}
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{info.source}</div>
                  <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                    {info.departure_time && formatDateTime(info.departure_time)}
                  </div>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '1.5rem' }}>→</div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{info.destination}</div>
                  <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                    {info.arrival_time && formatDateTime(info.arrival_time)}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', textAlign: 'center' }}>
              <span style={{ fontWeight: 700 }}>{info.bus_name}</span> • {info.bus_type} • {info.bus_number}
            </div>

            <hr className="ticket-divider" />

            <div className="ticket-row">
              <span className="ticket-label">Passenger</span>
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
              <span className="ticket-value" style={{ fontSize: '1.2rem', color: '#1e40af' }}>₹{booking.total_fare}</span>
            </div>

            {/* QR Code */}
            <div className="ticket-qr" style={{ marginTop: '2rem' }}>
              <p className="text-muted mb-1" style={{ fontSize: '0.85rem' }}>Scan QR code to verify ticket</p>
              {booking.qr_code_url ? (
                <img src={booking.qr_code_url} alt="QR Code" style={{ width: 160, height: 160 }} />
              ) : (
                <QRCodeSVG value={qrData} size={160} level="M" />
              )}
            </div>
          </div>
        </div>

        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/my-bookings')}>
            ← Back to My Bookings
          </button>
        </div>
      </div>
    </div>
  );
};

export default TicketView;