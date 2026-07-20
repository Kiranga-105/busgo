"""
Email notification utilities for BusGo.
Sends transactional emails for booking events.
Uses Django's built-in email backend (console in dev, SMTP in prod).
"""
import logging
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags

logger = logging.getLogger(__name__)


def _safe_send(subject, message, recipient_email, html_message=None):
    """Send email safely — log on failure, never raise."""
    try:
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@busgo.com')
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[recipient_email],
            html_message=html_message,
            fail_silently=False,
        )
        logger.info(f"Email sent to {recipient_email}: {subject}")
    except Exception as e:
        logger.warning(f"Email send failed to {recipient_email}: {e}")


def send_booking_confirmation(booking):
    """Send booking confirmation email to passenger."""
    subject = f"✅ Booking Confirmed – {booking.booking_id}"
    seats = ', '.join(booking.seats.values_list('seat_number', flat=True))
    schedule = booking.schedule

    message = (
        f"Dear {booking.passenger_name},\n\n"
        f"Your booking has been confirmed!\n\n"
        f"Booking ID:   {booking.booking_id}\n"
        f"Route:        {schedule.route.source_city.name} → {schedule.route.destination_city.name}\n"
        f"Bus:          {schedule.bus.bus_name} ({schedule.bus.bus_number})\n"
        f"Departure:    {schedule.departure_time.strftime('%d %b %Y, %I:%M %p')}\n"
        f"Arrival:      {schedule.arrival_time.strftime('%d %b %Y, %I:%M %p')}\n"
        f"Seats:        {seats}\n"
        f"Total Fare:   ₹{booking.total_fare}\n\n"
        f"Show your booking QR code at boarding. Have a safe journey!\n\n"
        f"– Team BusGo"
    )

    html_message = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 20px;">
      <div style="background: #1e40af; color: white; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">🚌 BusGo</h1>
        <p style="margin: 8px 0 0; opacity: 0.85;">Booking Confirmed!</p>
      </div>
      <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
        <p style="color: #374151;">Dear <strong>{booking.passenger_name}</strong>,</p>
        <p style="color: #374151;">Your booking has been <strong style="color: #16a34a;">confirmed</strong>. Here are your travel details:</p>
        <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #1e40af;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 6px 0; color: #64748b; width: 40%;">Booking ID</td><td style="font-weight: 700; font-family: monospace; font-size: 13px;">{booking.booking_id}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Route</td><td style="font-weight: 700;">{schedule.route.source_city.name} → {schedule.route.destination_city.name}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Bus</td><td>{schedule.bus.bus_name} ({schedule.bus.bus_number})</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Departure</td><td><strong>{schedule.departure_time.strftime('%d %b %Y, %I:%M %p')}</strong></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Arrival</td><td>{schedule.arrival_time.strftime('%d %b %Y, %I:%M %p')}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Seats</td><td><strong>{seats}</strong></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Total Fare</td><td style="font-size: 18px; font-weight: 800; color: #1e40af;">₹{booking.total_fare}</td></tr>
          </table>
        </div>
        <p style="color: #64748b; font-size: 14px;">Show your booking QR code at boarding. Have a safe journey!</p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center;">– Team BusGo | This is an automated email, please do not reply.</p>
      </div>
    </div>
    """

    _safe_send(subject, message, booking.passenger_email, html_message)


def send_booking_cancellation(booking):
    """Send cancellation notification email to passenger."""
    subject = f"❌ Booking Cancelled – {str(booking.booking_id)[:8]}"
    schedule = booking.schedule

    message = (
        f"Dear {booking.passenger_name},\n\n"
        f"Your booking has been cancelled.\n\n"
        f"Booking ID: {booking.booking_id}\n"
        f"Route:      {schedule.route.source_city.name} → {schedule.route.destination_city.name}\n"
        f"Departure:  {schedule.departure_time.strftime('%d %b %Y, %I:%M %p')}\n"
        f"Fare:       ₹{booking.total_fare}\n\n"
        f"If you paid for this booking, please request a refund from My Bookings.\n\n"
        f"– Team BusGo"
    )

    html_message = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 20px;">
      <div style="background: #dc2626; color: white; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">🚌 BusGo</h1>
        <p style="margin: 8px 0 0; opacity: 0.85;">Booking Cancelled</p>
      </div>
      <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px;">
        <p style="color: #374151;">Dear <strong>{booking.passenger_name}</strong>,</p>
        <p style="color: #374151;">Your booking has been <strong style="color: #dc2626;">cancelled</strong>.</p>
        <div style="background: #fef2f2; border-radius: 8px; padding: 16px; margin: 16px 0; border-left: 4px solid #dc2626;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 6px 0; color: #64748b; width: 40%;">Booking ID</td><td style="font-family: monospace; font-size: 13px;">{booking.booking_id}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Route</td><td><strong>{schedule.route.source_city.name} → {schedule.route.destination_city.name}</strong></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Departure</td><td>{schedule.departure_time.strftime('%d %b %Y, %I:%M %p')}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Fare</td><td>₹{booking.total_fare}</td></tr>
          </table>
        </div>
        <p style="color: #64748b; font-size: 14px;">If you paid for this booking, you can request a refund from the <strong>My Bookings</strong> page.</p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center;">– Team BusGo</p>
      </div>
    </div>
    """

    _safe_send(subject, message, booking.passenger_email, html_message)


def send_refund_confirmation(booking):
    """Send refund processed notification email."""
    subject = f"💰 Refund Processed – {str(booking.booking_id)[:8]}"

    message = (
        f"Dear {booking.passenger_name},\n\n"
        f"Your refund of ₹{booking.total_fare} has been processed for booking {booking.booking_id}.\n\n"
        f"Refunds typically appear in 3–7 business days depending on your payment method.\n\n"
        f"– Team BusGo"
    )

    html_message = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 20px;">
      <div style="background: #7c3aed; color: white; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">🚌 BusGo</h1>
        <p style="margin: 8px 0 0; opacity: 0.85;">Refund Processed</p>
      </div>
      <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px;">
        <p style="color: #374151;">Dear <strong>{booking.passenger_name}</strong>,</p>
        <p style="color: #374151;">Your refund of <strong style="color: #7c3aed; font-size: 20px;">₹{booking.total_fare}</strong> has been processed.</p>
        <p style="color: #64748b; font-size: 14px;">Booking ID: <code>{booking.booking_id}</code></p>
        <p style="color: #64748b; font-size: 14px;">Refunds typically appear within 3–7 business days depending on your payment provider.</p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center;">– Team BusGo</p>
      </div>
    </div>
    """

    _safe_send(subject, message, booking.passenger_email, html_message)


def send_schedule_change_notification(booking, change_details):
    """Notify passenger of a schedule change."""
    subject = f"📅 Schedule Change – Booking {str(booking.booking_id)[:8]}"

    message = (
        f"Dear {booking.passenger_name},\n\n"
        f"There has been a change to your bus schedule.\n\n"
        f"Booking ID: {booking.booking_id}\n"
        f"Change: {change_details}\n\n"
        f"Please check the app for updated timings.\n\n"
        f"– Team BusGo"
    )

    _safe_send(subject, message, booking.passenger_email)