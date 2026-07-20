import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getSchedule } from '../api/schedules';
import { createBooking } from '../api/bookings';
import { getProfile } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const formatTime = (dt) => new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

const SeatMap = ({ seats, bookedSeats, selectedSeats, onSeatClick }) => {
  const rows = {};
  seats.forEach(s => {
    const key = `${s.deck}-${s.row}`;
    if (!rows[key]) rows[key] = [];
    rows[key].push(s);
  });

  const sortedRows = Object.keys(rows).sort().map(k => rows[k].sort((a, b) => a.column - b.column));

  return (
    <div className="seat-map-container">
      <div className="seat-legend">
        <div className="seat-legend-item">
          <div className="seat seat-available" style={{ width: 28, height: 28, fontSize: '0.6rem' }}>A</div>
          <span>Available</span>
        </div>
        <div className="seat-legend-item">
          <div className="seat seat-selected" style={{ width: 28, height: 28, fontSize: '0.6rem' }}>S</div>
          <span>Selected</span>
        </div>
        <div className="seat-legend-item">
          <div className="seat seat-booked" style={{ width: 28, height: 28, fontSize: '0.6rem' }}>X</div>
          <span>Booked</span>
        </div>
      </div>

      <div style={{ background: '#f8fafc', borderRadius: 12, padding: '1.5rem', textAlign: 'center' }}>
        <div style={{ background: '#1e40af', color: 'white', padding: '0.5rem 2rem', borderRadius: '0 0 12px 12px', display: 'inline-block', marginBottom: '1.5rem', fontSize: '0.85rem', fontWeight: 700 }}>
          🚌 DRIVER
        </div>

        {sortedRows.map((row, rowIdx) => (
          <div key={rowIdx} className="seat-row" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
            {row.map((seat, colIdx) => {
              const isBooked = bookedSeats.includes(seat.seat_number);
              const isSelected = selectedSeats.includes(seat.seat_number);
              // Add aisle gap after column 2
              return (
                <React.Fragment key={seat.id}>
                  {colIdx === 2 && <div style={{ width: '1.5rem' }} />}
                  <div
                    className={`seat ${isBooked ? 'seat-booked' : isSelected ? 'seat-selected' : 'seat-available'}`}
                    onClick={() => !isBooked && onSeatClick(seat.seat_number)}
                    title={seat.seat_number}
                  >
                    {seat.seat_number}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

const ManualSeatSelector = ({ availableSeats, bookedSeats, selectedSeats, onToggle }) => {
  const totalSeats = Math.max(availableSeats + bookedSeats.length, 40);
  const seats = Array.from({ length: totalSeats }, (_, i) => {
    const num = String(i + 1);
    return { seat_number: num, id: i };
  });

  return (
    <div>
      <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
        ℹ️ Detailed seat map not configured. Select from available seat numbers below.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {seats.map(s => {
          const isBooked = bookedSeats.includes(s.seat_number);
          const isSelected = selectedSeats.includes(s.seat_number);
          return (
            <div
              key={s.id}
              className={`seat ${isBooked ? 'seat-booked' : isSelected ? 'seat-selected' : 'seat-available'}`}
              onClick={() => !isBooked && onToggle(s.seat_number)}
              title={`Seat ${s.seat_number}`}
              style={{ width: 44, height: 44, fontSize: '0.75rem' }}
            >
              {s.seat_number}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const SeatSelection = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [schedule, setSchedule] = useState(location.state?.schedule || null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengerInfo, setPassengerInfo] = useState({
    passenger_name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
    passenger_email: user?.email || '',
    passenger_phone: '',  // Will be filled from profile fetch below
  });
  const [loading, setLoading] = useState(!location.state?.schedule);
  const [booking, setBooking] = useState(false);

  // Fetch schedule if not passed via location state
  useEffect(() => {
    if (!schedule) {
      getSchedule(id)
        .then(setSchedule)
        .catch(() => toast.error('Failed to load schedule'))
        .finally(() => setLoading(false));
    }
  }, [id, schedule]);

  // Fetch user profile to get phone number (phone is not in JWT token payload)
  useEffect(() => {
    if (user) {
      getProfile()
        .then(profileData => {
          setPassengerInfo(prev => ({
            ...prev,
            passenger_phone: profileData.phone || '',
          }));
        })
        .catch(() => {/* silently ignore - user can type phone manually */});
    }
  }, [user]);

  const handleSeatClick = (seatNumber) => {
    setSelectedSeats(prev =>
      prev.includes(seatNumber)
        ? prev.filter(s => s !== seatNumber)
        : [...prev, seatNumber]
    );
  };

  const handleBook = async () => {
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat');
      return;
    }
    if (!passengerInfo.passenger_name || !passengerInfo.passenger_email || !passengerInfo.passenger_phone) {
      toast.error('Please fill in all passenger details');
      return;
    }

    setBooking(true);
    try {
      const booking = await createBooking({
        schedule: id,
        seat_numbers: selectedSeats,
        ...passengerInfo,
      });
      toast.success('Seats reserved! Proceed to payment.');
      navigate(`/booking/${booking.id}/payment`, { state: { booking, schedule } });
    } catch (err) {
      const msg = err.response?.data?.non_field_errors?.[0]
        || err.response?.data?.detail
        || 'Booking failed. Please try again.';
      toast.error(msg);
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <div className="loading">Loading seat map...</div>;
  if (!schedule) return <div className="empty-state"><h3>Schedule not found</h3></div>;

  const busSeats = schedule.bus_detail?.seats || [];
  const bookedSeats = schedule.booked_seats || [];
  const fare = parseFloat(schedule.fare);
  const total = fare * selectedSeats.length;

  return (
    <div className="page">
      <div className="container">
        {/* Back Button */}
        <button
          className="btn btn-outline btn-sm mb-2"
          onClick={() => navigate(-1)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          ← Back to Search Results
        </button>

        {/* Schedule Summary */}
        <div className="card mb-3">
          <div className="flex-between">
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                {schedule.route_detail?.source_city_name || schedule.source_city} →{' '}
                {schedule.route_detail?.destination_city_name || schedule.destination_city}
              </h2>
              <p className="text-muted">
                {schedule.bus_detail?.bus_name || schedule.bus_name} •{' '}
                {formatTime(schedule.departure_time)} → {formatTime(schedule.arrival_time)}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e40af' }}>₹{fare}</div>
              <div className="text-muted" style={{ fontSize: '0.85rem' }}>per seat</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '2rem', alignItems: 'start' }}>
          {/* Seat Map */}
          <div className="card">
            <h3 style={{ marginBottom: '1.5rem', fontWeight: 700 }}>Select Seats</h3>
            {busSeats.length > 0 ? (
              <SeatMap
                seats={busSeats}
                bookedSeats={bookedSeats}
                selectedSeats={selectedSeats}
                onSeatClick={handleSeatClick}
              />
            ) : (
              <ManualSeatSelector
                availableSeats={schedule.available_seats || 0}
                bookedSeats={bookedSeats}
                selectedSeats={selectedSeats}
                onToggle={handleSeatClick}
              />
            )}
          </div>

          {/* Booking Summary */}
          <div>
            <div className="card mb-2">
              <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Passenger Details</h3>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-control" value={passengerInfo.passenger_name}
                  onChange={e => setPassengerInfo({ ...passengerInfo, passenger_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={passengerInfo.passenger_email}
                  onChange={e => setPassengerInfo({ ...passengerInfo, passenger_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-control" value={passengerInfo.passenger_phone}
                  onChange={e => setPassengerInfo({ ...passengerInfo, passenger_phone: e.target.value })} />
              </div>
            </div>

            <div className="seat-summary card">
              <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Booking Summary</h3>
              <div className="ticket-row">
                <span className="ticket-label">Selected Seats</span>
                <span className="ticket-value">{selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}</span>
              </div>
              <div className="ticket-row">
                <span className="ticket-label">Fare per seat</span>
                <span className="ticket-value">₹{fare}</span>
              </div>
              <div className="ticket-row" style={{ borderTop: '2px solid #e2e8f0', paddingTop: '0.8rem', marginTop: '0.5rem' }}>
                <span style={{ fontWeight: 700 }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: '1.3rem', color: '#1e40af' }}>₹{total}</span>
              </div>
              <button
                className="btn btn-primary btn-full btn-lg mt-2"
                onClick={handleBook}
                disabled={booking || selectedSeats.length === 0}
              >
                {booking ? 'Reserving...' : `Reserve ${selectedSeats.length} Seat${selectedSeats.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;