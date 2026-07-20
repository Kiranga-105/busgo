from django.urls import path
from .views import (
    BookingListCreateView,
    BookingDetailView,
    BookingCancelView,
    BookingRefundView,
    AdminBookingListView,
    AdminSeatOverrideView,
    AdminAnalyticsView,
    AdminReportExportView,
)
from .reports import DailyBookingsReportView, RevenueReportView

urlpatterns = [
    path('', BookingListCreateView.as_view(), name='booking-list'),
    path('<int:pk>/', BookingDetailView.as_view(), name='booking-detail'),
    path('<int:pk>/cancel/', BookingCancelView.as_view(), name='booking-cancel'),
    path('<int:pk>/refund/', BookingRefundView.as_view(), name='booking-refund'),
    path('admin/all/', AdminBookingListView.as_view(), name='admin-booking-list'),
    path('admin/seats/<int:schedule_id>/', AdminSeatOverrideView.as_view(), name='admin-seat-override'),
    path('admin/analytics/', AdminAnalyticsView.as_view(), name='admin-analytics'),
    path('admin/export/', AdminReportExportView.as_view(), name='admin-report-export'),
    # Advanced reports
    path('admin/reports/daily/', DailyBookingsReportView.as_view(), name='admin-report-daily'),
    path('admin/reports/revenue/', RevenueReportView.as_view(), name='admin-report-revenue'),
]