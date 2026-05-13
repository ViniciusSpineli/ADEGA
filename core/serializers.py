from django.db import transaction
from rest_framework import serializers

from .models import Estoque, Produto


class ProdutoSerializer(serializers.ModelSerializer):
    estoque_atual = serializers.DecimalField(
        max_digits=12,
        decimal_places=3,
        source="estoque.estoque_atual",
        read_only=True,
    )

    class Meta:
        model = Produto
        fields = (
            "id_produto",
            "nome_produto",
            "categoria",
            "referencia",
            "marca",
            "observacao",
            "preco_custo",
            "preco_venda",
            "estoque_minimo",
            "unidade_medida",
            "ativo",
            "controla_estoque",
            "estoque_atual",
        )
        read_only_fields = ("id_produto", "estoque_atual")

    def validate_nome_produto(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("O nome do produto e obrigatorio.")
        return value.strip()

    def validate_preco_custo(self, value):
        if value < 0:
            raise serializers.ValidationError("O preco de custo nao pode ser negativo.")
        return value

    def validate_preco_venda(self, value):
        if value < 0:
            raise serializers.ValidationError("O preco de venda nao pode ser negativo.")
        return value

    def validate_estoque_minimo(self, value):
        if value < 0:
            raise serializers.ValidationError("O estoque minimo nao pode ser negativo.")
        return value

    def validate(self, attrs):
        preco_custo = attrs.get("preco_custo", 0)
        preco_venda = attrs.get("preco_venda", 0)
        if preco_venda < preco_custo:
            raise serializers.ValidationError(
                {"preco_venda": "O preco de venda nao pode ser menor que o preco de custo."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        produto = Produto.objects.create(**validated_data)
        Estoque.objects.create(produto=produto, estoque_atual=0)
        return produto
