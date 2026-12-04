from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('api/estado/', views.api_estado, name='api_estado'),
    path('api/consolidado-anual/', views.api_consolidado_anual, name='api_consolidado_anual'),
    path('api/promover-alunos/', views.api_promover_alunos, name='api_promover_alunos'),
    path('api/horario/', views.api_horario, name='api_horario'),
    path('api/dashboard-operacional/', views.api_dashboard_operacional, name='api_dashboard_operacional'),
    path('api/importar-xlsx/', views.api_importar_xlsx, name='api_importar_xlsx'),
    path('api/upload-foto/', views.api_upload_foto, name='api_upload_foto'),
]
