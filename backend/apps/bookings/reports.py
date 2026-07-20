"""
Admin report views for BusGo.

Reports:
  1. DailyBookingsReportView  GET /api/bookings/admin/reports/daily/
  2. RevenueReportView        GET /api/bookings/admin/reports/revenue/

Both support:
  - Filters via query params
  - JSON response (paginated) for the UI table
  - ?export=csv  -> CSV download
  - ?export=pdf  -> PDF download
"""

import csv
import io
from decimal import Decimal
from datetime import date, timedelta

from django.db.models import Count, Sum, Q
from django.db.models.functions import TruncDate, TruncWeek, TruncMonth, TruncQuarter
from django.http import HttpResponse
from django.utils import timezone

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminUser
from apps.bookings.models import Booking, BookedSeat
from apps.payments.models import Payment


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class ReportPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 500


def _parse_date(val, default):
    """Parse YYYY-MM-DD string to date; return default on failure."""
    if val:
        try:
            return date.fromisoformat(val)
        except ValueError:
            pass
    return default


def _date_range_defaults(period):
    """Return (date_from, date_to) defaults based on period shorthand."""
    today = date.today()
    if period == 'week':
        return today - timedelta(days=6), today
    if period == 'month':
        return today.replace(day=1), today
    if period == 'quarter':
        qm = ((today.month - 1) // 3) * 3 + 1
        return today.replace(month=qm, day=1), today
    # default / 'day': last 30 days
    return today - timedelta(days=29), today


# ---------------------------------------------------------------------------
# 1. Daily Bookings Report
# ---------------------------------------------------------------------------

class DailyBookingsReportView(APIView):
    """
    GET /api/bookings/admin/reports/daily/

    Query params:
      date_from   YYYY-MM-DD  (default: 30 days ago)
      date_to     YYYY-MM-DD  (default: today)
      period      day | week | month
      status      confirmed | cancelled | pending | refunded
      route_id    integer
      user_type   new | repeat
      export      csv | pdf
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        p = request.query_params
        period = p.get('period', 'day')
        df, dt = _date_range_defaults(period)
        date_from = _parse_date(p.get('date_from'), df)
        date_to   = _parse_date(p.get('date_to'),   dt)

        # Base queryset
        qs = Booking.objects.filter(
            created_at__date__gte=date_from,
            created_at__date__lte=date_to,
        ).select_related(
            'schedule__route__source_city',
            'schedule__route__destination_city',
            'schedule__bus', 'user',
        )

        # --- Filters ---
        status_f = p.get('status')
        if status_f:
            qs = qs.filter(status=status_f)

        route_id = p.get('route_id')
        if route_id:
            qs = qs.filter(schedule__route_id=route_id)

        user_type = p.get('user_type')
        if user_type in ('new', 'repeat'):
            user_booking_counts = (
                Booking.objects
                .filter(created_at__date__lte=date_to)
                .values('user_id')
                .annotate(cnt=Count('id'))
            )
            if user_type == 'new':
                target_ids = [r['user_id'] for r in user_booking_counts if r['cnt'] == 1]
            else:
                target_ids = [r['user_id'] for r in user_booking_counts if r['cnt'] > 1]
            qs = qs.filter(user_id__in=target_ids)

        # --- KPIs ---
        total     = qs.count()
        confirmed = qs.filter(status='confirmed').count()
        cancelled = qs.filter(status='cancelled').count()
        pending   = qs.filter(status='pending').count()
        refunded  = qs.filter(status='refunded').count()

        total_seats    = BookedSeat.objects.filter(booking__in=qs).count()
        cancel_rate    = round(cancelled / total * 100, 2) if total else 0
        avg_seats      = round(total_seats / total, 2) if total else 0

        # Occupancy %
        from apps.schedules.models import Schedule
        sched_qs = Schedule.objects.filter(
            departure_time__date__gte=date_from,
            departure_time__date__lte=date_to,
        )
        if route_id:
            sched_qs = sched_qs.filter(route_id=route_id)
        total_capacity = sched_qs.aggregate(cap=Sum('bus__total_seats'))['cap'] or 0
        confirmed_seats = BookedSeat.objects.filter(
            booking__in=qs.filter(status='confirmed')
        ).count()
        occupancy_pct = round(confirmed_seats / total_capacity * 100, 2) if total_capacity else 0

        # New vs repeat user counts
        all_ub = (
            Booking.objects
            .filter(created_at__date__lte=date_to)
            .values('user_id')
            .annotate(cnt=Count('id'))
        )
        new_ids    = {r['user_id'] for r in all_ub if r['cnt'] == 1}
        repeat_ids = {r['user_id'] for r in all_ub if r['cnt'] > 1}
        new_cnt    = qs.filter(user_id__in=new_ids).count()
        repeat_cnt = qs.filter(user_id__in=repeat_ids).count()

        kpis = {
            'total_bookings':        total,
            'confirmed':             confirmed,
            'cancelled':             cancelled,
            'pending':               pending,
            'refunded':              refunded,
            'cancellation_rate_pct': cancel_rate,
            'occupancy_pct':         occupancy_pct,
            'avg_seats_per_booking': avg_seats,
            'new_user_bookings':     new_cnt,
            'repeat_user_bookings':  repeat_cnt,
        }

        # --- Grouped rows ---
        trunc_fn = {'week': TruncWeek, 'month': TruncMonth}.get(period, TruncDate)

        rows_qs = (
            qs
            .annotate(period_date=trunc_fn('created_at'))
            .values('period_date')
            .annotate(
                bookings=Count('id'),
                confirmed_cnt=Count('id', filter=Q(status='confirmed')),
                cancelled_cnt=Count('id', filter=Q(status='cancelled')),
                pending_cnt=Count('id', filter=Q(status='pending')),
                total_seats_cnt=Count('seats'),
                revenue=Sum('total_fare', filter=Q(status='confirmed')),
            )
            .order_by('period_date')
        )

        rows = [
            {
                'date':        r['period_date'].strftime('%Y-%m-%d') if r['period_date'] else '',
                'bookings':    r['bookings'],
                'confirmed':   r['confirmed_cnt'],
                'cancelled':   r['cancelled_cnt'],
                'pending':     r['pending_cnt'],
                'total_seats': r['total_seats_cnt'],
                'revenue':     float(r['revenue'] or 0),
            }
            for r in rows_qs
        ]

        # --- Export ---
        export = p.get('export', '').lower()
        if export == 'csv':
            return self._export_csv(rows, date_from, date_to, kpis)
        if export == 'pdf':
            return self._export_pdf(rows, date_from, date_to, kpis)

        # --- Paginated JSON ---
        paginator = ReportPagination()
        page = paginator.paginate_queryset(rows, request)
        return paginator.get_paginated_response({'kpis': kpis, 'results': page})

    # ------------------------------------------------------------------
    def _export_csv(self, rows, date_from, date_to, kpis):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            f'attachment; filename="daily_bookings_{date_from}_{date_to}.csv"'
        )
        w = csv.writer(response)
        w.writerow(['Daily Bookings Report'])
        w.writerow([f'Period: {date_from} to {date_to}'])
        w.writerow([])
        w.writerow(['--- KPIs ---'])
        kpi_labels = {
            'total_bookings':        'Total Bookings',
            'confirmed':             'Confirmed',
            'cancelled':             'Cancelled',
            'pending':               'Pending',
            'refunded':              'Refunded',
            'cancellation_rate_pct': 'Cancellation Rate (%)',
            'occupancy_pct':         'Occupancy (%)',
            'avg_seats_per_booking': 'Avg Seats / Booking',
            'new_user_bookings':     'New User Bookings',
            'repeat_user_bookings':  'Repeat User Bookings',
        }
        for k, label in kpi_labels.items():
            w.writerow([label, kpis.get(k, '')])
        w.writerow([])
        w.writerow(['Date', 'Total Bookings', 'Confirmed', 'Cancelled',
                    'Pending', 'Total Seats', 'Revenue (INR)'])
        for r in rows:
            w.writerow([
                r['date'], r['bookings'], r['confirmed'],
                r['cancelled'], r['pending'], r['total_seats'],
                f"{r['revenue']:.2f}",
            ])
        return response

    # ------------------------------------------------------------------
    def _export_pdf(self, rows, date_from, date_to, kpis):
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import cm
        from reportlab.platypus import (
            SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        )

        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf, pagesize=landscape(A4),
            rightMargin=1.5*cm, leftMargin=1.5*cm,
            topMargin=2*cm, bottomMargin=2*cm,
        )
        styles = getSampleStyleSheet()
        els = []

        els.append(Paragraph('Daily Bookings Report', styles['Title']))
        els.append(Paragraph(f'Period: {date_from} to {date_to}', styles['Normal']))
        els.append(Spacer(1, 0.4*cm))

        kpi_labels = {
            'total_bookings':        'Total Bookings',
            'confirmed':             'Confirmed',
            'cancelled':             'Cancelled',
            'pending':               'Pending',
            'refunded':              'Refunded',
            'cancellation_rate_pct': 'Cancellation Rate (%)',
            'occupancy_pct':         'Occupancy (%)',
            'avg_seats_per_booking': 'Avg Seats / Booking',
            'new_user_bookings':     'New User Bookings',
            'repeat_user_bookings':  'Repeat User Bookings',
        }
        kpi_data = [['KPI', 'Value']] + [
            [label, str(kpis.get(k, ''))] for k, label in kpi_labels.items()
        ]
        kpi_tbl = Table(kpi_data, colWidths=[8*cm, 5*cm])
        kpi_tbl.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 0),  colors.HexColor('#1e40af')),
            ('TEXTCOLOR',     (0, 0), (-1, 0),  colors.white),
            ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 9),
            ('ROWBACKGROUNDS',(0, 1), (-1, -1), [colors.white, colors.HexColor('#f1f5f9')]),
            ('GRID',          (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('ALIGN',         (1, 0), (1, -1),  'RIGHT'),
            ('TOPPADDING',    (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        els.append(kpi_tbl)
        els.append(Spacer(1, 0.6*cm))

        els.append(Paragraph('Detailed Breakdown', styles['Heading2']))
        els.append(Spacer(1, 0.2*cm))

        hdr = ['Date', 'Total', 'Confirmed', 'Cancelled', 'Pending', 'Seats', 'Revenue (INR)']
        data = [hdr] + [
            [r['date'], r['bookings'], r['confirmed'],
             r['cancelled'], r['pending'], r['total_seats'],
             f"{r['revenue']:.2f}"]
            for r in rows
        ]
        col_w = [4*cm, 2.5*cm, 2.8*cm, 2.8*cm, 2.5*cm, 2.5*cm, 3.5*cm]
        tbl = Table(data, colWidths=col_w, repeatRows=1)
        tbl.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 0),  colors.HexColor('#1e40af')),
            ('TEXTCOLOR',     (0, 0), (-1, 0),  colors.white),
            ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 8),
            ('ROWBACKGROUNDS',(0, 1), (-1, -1), [colors.white, colors.HexColor('#f1f5f9')]),
            ('GRID',          (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('ALIGN',         (1, 0), (-1, -1), 'RIGHT'),
            ('TOPPADDING',    (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        els.append(tbl)

        doc.build(els)
        buf.seek(0)
        resp = HttpResponse(buf, content_type='application/pdf')
        resp['Content-Disposition'] = (
            f'attachment; filename="daily_bookings_{date_from}_{date_to}.pdf"'
        )
        return resp


# ---------------------------------------------------------------------------
# 2. Revenue Report
# ---------------------------------------------------------------------------

class RevenueReportView(APIView):
    """
    GET /api/bookings/admin/reports/revenue/

    Query params:
      date_from        YYYY-MM-DD
      date_to          YYYY-MM-DD
      period           day | week | month | quarter
      route_id         integer
      payment_method   upi | card | wallet | net_banking | mock
      include_refunds  true | false  (default false)
      export           csv | pdf
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        p = request.query_params
        period = p.get('period', 'day')
        df, dt = _date_range_defaults(period)
        date_from = _parse_date(p.get('date_from'), df)
        date_to   = _parse_date(p.get('date_to'),   dt)
        include_refunds = p.get('include_refunds', 'false').lower() == 'true'

        # Base payment queryset
        pqs = Payment.objects.filter(
            created_at__date__gte=date_from,
            created_at__date__lte=date_to,
        ).select_related(
            'booking__schedule__route__source_city',
            'booking__schedule__route__destination_city',
            'booking__schedule__bus',
        )

        route_id = p.get('route_id')
        if route_id:
            pqs = pqs.filter(booking__schedule__route_id=route_id)

        pm_filter = p.get('payment_method')
        if pm_filter:
            pqs = pqs.filter(payment_method=pm_filter)

        success_qs = pqs.filter(status='success')
        refund_qs  = pqs.filter(status='refunded')

        # --- KPIs ---
        total_revenue   = success_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0')
        refunded_amount = refund_qs.aggregate(t=Sum('amount'))['t'] or Decimal('0')
        total_tx        = success_qs.count()
        avg_val         = (total_revenue / total_tx) if total_tx else Decimal('0')

        from apps.schedules.models import Schedule
        sched_qs = Schedule.objects.filter(
            departure_time__date__gte=date_from,
            departure_time__date__lte=date_to,
        )
        if route_id:
            sched_qs = sched_qs.filter(route_id=route_id)
        bus_count = sched_qs.values('bus_id').distinct().count()
        avg_rev_per_bus = round(float(total_revenue) / bus_count, 2) if bus_count else 0

        method_breakdown = {}
        for row in (
            success_qs
            .values('payment_method')
            .annotate(cnt=Count('id'), amt=Sum('amount'))
        ):
            method_breakdown[row['payment_method']] = {
                'count':  row['cnt'],
                'amount': float(row['amt'] or 0),
                'pct':    round(row['cnt'] / total_tx * 100, 1) if total_tx else 0,
            }

        kpis = {
            'total_revenue':       float(total_revenue),
            'refunded_amount':     float(refunded_amount),
            'net_revenue':         float(total_revenue - refunded_amount),
            'total_transactions':  total_tx,
            'avg_booking_value':   round(float(avg_val), 2),
            'avg_revenue_per_bus': avg_rev_per_bus,
            'payment_methods':     method_breakdown,
        }

        # --- Grouped rows ---
        trunc_fn = {
            'week':    TruncWeek,
            'month':   TruncMonth,
            'quarter': TruncQuarter,
        }.get(period, TruncDate)

        rows_qs = (
            success_qs
            .annotate(period_date=trunc_fn('created_at'))
            .values('period_date')
            .annotate(
                revenue=Sum('amount'),
                transactions=Count('id'),
                upi=Sum('amount', filter=Q(payment_method='upi')),
                card=Sum('amount', filter=Q(payment_method='card')),
                wallet=Sum('amount', filter=Q(payment_method='wallet')),
                net_banking=Sum('amount', filter=Q(payment_method='net_banking')),
                mock=Sum('amount', filter=Q(payment_method='mock')),
            )
            .order_by('period_date')
        )

        # Refunds per period
        refund_by_period = {}
        if include_refunds:
            for r in (
                refund_qs
                .annotate(period_date=trunc_fn('created_at'))
                .values('period_date')
                .annotate(refunds=Sum('amount'))
            ):
                k = r['period_date'].strftime('%Y-%m-%d') if r['period_date'] else ''
                refund_by_period[k] = float(r['refunds'] or 0)

        rows = []
        for r in rows_qs:
            pk = r['period_date'].strftime('%Y-%m-%d') if r['period_date'] else ''
            rev = float(r['revenue'] or 0)
            tx  = r['transactions']
            rows.append({
                'date':         pk,
                'revenue':      rev,
                'transactions': tx,
                'avg_value':    round(rev / tx, 2) if tx else 0,
                'upi':          float(r['upi']         or 0),
                'card':         float(r['card']        or 0),
                'wallet':       float(r['wallet']      or 0),
                'net_banking':  float(r['net_banking'] or 0),
                'mock':         float(r['mock']        or 0),
                'refunds':      refund_by_period.get(pk, 0),
            })

        # --- Export ---
        export = p.get('export', '').lower()
        if export == 'csv':
            return self._export_csv(rows, date_from, date_to, kpis, include_refunds)
        if export == 'pdf':
            return self._export_pdf(rows, date_from, date_to, kpis, include_refunds)

        # --- Paginated JSON ---
        paginator = ReportPagination()
        page = paginator.paginate_queryset(rows, request)
        return paginator.get_paginated_response({'kpis': kpis, 'results': page})

    # ------------------------------------------------------------------
    def _export_csv(self, rows, date_from, date_to, kpis, include_refunds):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            f'attachment; filename="revenue_report_{date_from}_{date_to}.csv"'
        )
        w = csv.writer(response)
        w.writerow(['Revenue Summary Report'])
        w.writerow([f'Period: {date_from} to {date_to}'])
        w.writerow([])
        w.writerow(['--- KPIs ---'])
        w.writerow(['Total Revenue (INR)',      f"{kpis['total_revenue']:.2f}"])
        w.writerow(['Refunded Amount (INR)',    f"{kpis['refunded_amount']:.2f}"])
        w.writerow(['Net Revenue (INR)',        f"{kpis['net_revenue']:.2f}"])
        w.writerow(['Total Transactions',       kpis['total_transactions']])
        w.writerow(['Avg Booking Value (INR)',  f"{kpis['avg_booking_value']:.2f}"])
        w.writerow(['Avg Revenue / Bus (INR)',  f"{kpis['avg_revenue_per_bus']:.2f}"])
        w.writerow([])
        w.writerow(['Payment Method Breakdown'])
        w.writerow(['Method', 'Transactions', 'Amount (INR)', 'Share (%)'])
        for method, d in kpis.get('payment_methods', {}).items():
            w.writerow([method, d['count'], f"{d['amount']:.2f}", d['pct']])
        w.writerow([])

        cols = ['Date', 'Revenue (INR)', 'Transactions', 'Avg Value (INR)',
                'UPI (INR)', 'Card (INR)', 'Wallet (INR)', 'Net Banking (INR)', 'Mock (INR)']
        if include_refunds:
            cols.append('Refunds (INR)')
        w.writerow(cols)
        for r in rows:
            row = [
                r['date'], f"{r['revenue']:.2f}", r['transactions'],
                f"{r['avg_value']:.2f}", f"{r['upi']:.2f}",
                f"{r['card']:.2f}", f"{r['wallet']:.2f}",
                f"{r['net_banking']:.2f}", f"{r['mock']:.2f}",
            ]
            if include_refunds:
                row.append(f"{r['refunds']:.2f}")
            w.writerow(row)
        return response

    # ------------------------------------------------------------------
    def _export_pdf(self, rows, date_from, date_to, kpis, include_refunds):
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib.units import cm
        from reportlab.platypus import (
            SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        )

        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf, pagesize=landscape(A4),
            rightMargin=1.5*cm, leftMargin=1.5*cm,
            topMargin=2*cm, bottomMargin=2*cm,
        )
        styles = getSampleStyleSheet()
        els = []

        els.append(Paragraph('Revenue Summary Report', styles['Title']))
        els.append(Paragraph(f'Period: {date_from} to {date_to}', styles['Normal']))
        els.append(Spacer(1, 0.4*cm))

        # KPI block
        kpi_data = [['KPI', 'Value'],
                    ['Total Revenue (INR)',     f"INR {kpis['total_revenue']:.2f}"],
                    ['Refunded Amount (INR)',   f"INR {kpis['refunded_amount']:.2f}"],
                    ['Net Revenue (INR)',        f"INR {kpis['net_revenue']:.2f}"],
                    ['Total Transactions',       str(kpis['total_transactions'])],
                    ['Avg Booking Value (INR)', f"INR {kpis['avg_booking_value']:.2f}"],
                    ['Avg Revenue / Bus (INR)', f"INR {kpis['avg_revenue_per_bus']:.2f}"]]
        for method, d in kpis.get('payment_methods', {}).items():
            kpi_data.append([
                f'{method.upper()} Share',
                f"{d['pct']}% (INR {d['amount']:.2f}, {d['count']} txn)",
            ])

        kpi_tbl = Table(kpi_data, colWidths=[8*cm, 9*cm])
        kpi_tbl.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 0),  colors.HexColor('#7c3aed')),
            ('TEXTCOLOR',     (0, 0), (-1, 0),  colors.white),
            ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 9),
            ('ROWBACKGROUNDS',(0, 1), (-1, -1), [colors.white, colors.HexColor('#f5f3ff')]),
            ('GRID',          (0, 0), (-1, -1), 0.5, colors.HexColor('#ddd6fe')),
            ('ALIGN',         (1, 0), (1, -1),  'RIGHT'),
            ('TOPPADDING',    (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        els.append(kpi_tbl)
        els.append(Spacer(1, 0.6*cm))

        els.append(Paragraph('Revenue Breakdown', styles['Heading2']))
        els.append(Spacer(1, 0.2*cm))

        hdr = ['Date', 'Revenue', 'Txns', 'Avg',
               'UPI', 'Card', 'Wallet', 'Net Bkg', 'Mock']
        if include_refunds:
            hdr.append('Refunds')
        data = [hdr]
        for r in rows:
            row = [
                r['date'], f"{r['revenue']:.2f}", r['transactions'],
                f"{r['avg_value']:.2f}", f"{r['upi']:.2f}",
                f"{r['card']:.2f}", f"{r['wallet']:.2f}",
                f"{r['net_banking']:.2f}", f"{r['mock']:.2f}",
            ]
            if include_refunds:
                row.append(f"{r['refunds']:.2f}")
            data.append(row)

        n_cols = len(hdr)
        base_w = 2.8*cm
        col_w = [3.5*cm] + [base_w] * (n_cols - 1)
        tbl = Table(data, colWidths=col_w, repeatRows=1)
        tbl.setStyle(TableStyle([
            ('BACKGROUND',    (0, 0), (-1, 0),  colors.HexColor('#7c3aed')),
            ('TEXTCOLOR',     (0, 0), (-1, 0),  colors.white),
            ('FONTNAME',      (0, 0), (-1, 0),  'Helvetica-Bold'),
            ('FONTSIZE',      (0, 0), (-1, -1), 8),
            ('ROWBACKGROUNDS',(0, 1), (-1, -1), [colors.white, colors.HexColor('#f5f3ff')]),
            ('GRID',          (0, 0), (-1, -1), 0.5, colors.HexColor('#ddd6fe')),
            ('ALIGN',         (1, 0), (-1, -1), 'RIGHT'),
            ('TOPPADDING',    (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        els.append(tbl)

        doc.build(els)
        buf.seek(0)
        resp = HttpResponse(buf, content_type='application/pdf')
        resp['Content-Disposition'] = (
            f'attachment; filename="revenue_report_{date_from}_{date_to}.pdf"'
        )
        return resp
