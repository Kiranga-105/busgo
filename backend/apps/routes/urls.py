from django.urls import path
from .views import (
    CityListCreateView, CityDetailView,
    StopListCreateView, StopDetailView,
    RouteListCreateView, RouteDetailView,
)

urlpatterns = [
    path('cities/', CityListCreateView.as_view(), name='city-list'),
    path('cities/<int:pk>/', CityDetailView.as_view(), name='city-detail'),
    path('stops/', StopListCreateView.as_view(), name='stop-list'),
    path('stops/<int:pk>/', StopDetailView.as_view(), name='stop-detail'),
    path('', RouteListCreateView.as_view(), name='route-list'),
    path('<int:pk>/', RouteDetailView.as_view(), name='route-detail'),
]