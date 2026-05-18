from django.db.models import Q
from django.shortcuts import render
from rest_framework import status, viewsets
from rest_framework.response import Response

from .models import Pessoa, Produto
from .serializers import PessoaSerializer, ProdutoSerializer


def index(request):
    return render(request, "index.html")


class ProdutoViewSet(viewsets.ModelViewSet):
    queryset = Produto.objects.select_related("estoque").all().order_by("-id_produto")
    serializer_class = ProdutoSerializer


class PessoaViewSet(viewsets.ModelViewSet):
    queryset = Pessoa.objects.all().order_by("nome_razao_social")
    serializer_class = PessoaSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        search = (self.request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(nome_razao_social__icontains=search)
                | Q(nome_fantasia__icontains=search)
                | Q(cpf_cnpj__icontains=search)
                | Q(telefone__icontains=search)
                | Q(email__icontains=search)
                | Q(cidade__icontains=search)
            )
        return queryset

    def destroy(self, request, *args, **kwargs):
        pessoa = self.get_object()
        pessoa.ativo = False
        pessoa.save(update_fields=["ativo", "data_atualizacao"])
        return Response(status=status.HTTP_204_NO_CONTENT)
