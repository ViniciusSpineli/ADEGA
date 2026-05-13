from django.urls import path

from .views import ProdutoListCreateAPIView, index

urlpatterns = [
    path("", index, name="index"),
    path("api/produtos/", ProdutoListCreateAPIView.as_view(), name="api-produtos"),
]
