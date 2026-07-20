from django.urls import path
from .views import BusListCreateView, BusDetailView, SeatLayoutListCreateView, SeatLayoutDetailView

urlpatterns = [
    path('', BusListCreateView.as_view(), name='bus-list'),
    path('<int:pk>/', BusDetailView.as_view(), name='bus-detail'),
    path('<int:bus_id>/seats/', SeatLayoutListCreateView.as_view(), name='bus-seats'),
    path('<int:bus_id>/seats/<int:pk>/', SeatLayoutDetailView.as_view(), name='bus-seat-detail'),
]