from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import PessoaViewSet, ProdutoViewSet

router = DefaultRouter()
router.register(r"produtos", ProdutoViewSet, basename="produtos")
router.register(r"pessoas", PessoaViewSet, basename="pessoas")

urlpatterns = [
    path("", include(router.urls)),
]
