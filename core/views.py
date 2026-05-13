from django.shortcuts import render
from rest_framework import generics

from .models import Produto
from .serializers import ProdutoSerializer


def index(request):
    return render(request, "index.html")


class ProdutoListCreateAPIView(generics.ListCreateAPIView):
    queryset = Produto.objects.select_related("estoque").all().order_by("-id_produto")
    serializer_class = ProdutoSerializer
