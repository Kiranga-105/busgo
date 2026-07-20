from django.urls import path
from .views import InitiatePaymentView, PaymentDetailView, AdminPaymentListView

urlpatterns = [
    path('', InitiatePaymentView.as_view(), name='payment-initiate'),
    path('<int:pk>/', PaymentDetailView.as_view(), name='payment-detail'),
    path('admin/all/', AdminPaymentListView.as_view(), name='admin-payment-list'),
]