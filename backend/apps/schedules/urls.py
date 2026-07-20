from django.urls import path
from .views import ScheduleSearchView, ScheduleListCreateView, ScheduleDetailView

urlpatterns = [
    path('search/', ScheduleSearchView.as_view(), name='schedule-search'),
    path('', ScheduleListCreateView.as_view(), name='schedule-list'),
    path('<int:pk>/', ScheduleDetailView.as_view(), name='schedule-detail'),
]