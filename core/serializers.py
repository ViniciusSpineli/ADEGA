from django.db import transaction
from rest_framework import serializers

from .models import Estoque, Pessoa, Produto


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


class PessoaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pessoa
        fields = (
            "id_pessoa",
            "nome_razao_social",
            "nome_fantasia",
            "tipo_pessoa",
            "cpf_cnpj",
            "rg_ie",
            "eh_cliente",
            "eh_fornecedor",
            "eh_funcionario",
            "eh_empresa",
            "telefone",
            "email",
            "whatsapp",
            "cep",
            "endereco",
            "numero",
            "complemento",
            "bairro",
            "cidade",
            "uf",
            "observacao",
            "ativo",
            "permite_fiado",
            "recebe_notificacoes",
            "data_cadastro",
            "data_atualizacao",
        )
        read_only_fields = ("id_pessoa", "data_cadastro", "data_atualizacao")

    def validate(self, attrs):
        instance = getattr(self, "instance", None)
        nome = attrs.get("nome_razao_social", getattr(instance, "nome_razao_social", ""))
        tipo = attrs.get("tipo_pessoa", getattr(instance, "tipo_pessoa", ""))
        email = attrs.get("email", getattr(instance, "email", ""))

        eh_cliente = attrs.get("eh_cliente", getattr(instance, "eh_cliente", False))
        eh_fornecedor = attrs.get("eh_fornecedor", getattr(instance, "eh_fornecedor", False))
        eh_funcionario = attrs.get("eh_funcionario", getattr(instance, "eh_funcionario", False))
        eh_empresa = attrs.get("eh_empresa", getattr(instance, "eh_empresa", False))

        if not str(nome).strip():
            raise serializers.ValidationError({"nome_razao_social": "Nome/Razao Social e obrigatorio."})

        if not tipo:
            raise serializers.ValidationError({"tipo_pessoa": "Tipo de pessoa e obrigatorio."})

        if tipo not in [Pessoa.TipoPessoa.FISICA, Pessoa.TipoPessoa.JURIDICA]:
            raise serializers.ValidationError({"tipo_pessoa": "Tipo de pessoa deve ser FISICA ou JURIDICA."})

        if email and "@" not in str(email):
            raise serializers.ValidationError({"email": "Informe um e-mail valido."})

        if not any([eh_cliente, eh_fornecedor, eh_funcionario, eh_empresa]):
            raise serializers.ValidationError(
                {"non_field_errors": ["Marque pelo menos uma classificacao para a pessoa."]}
            )

        return attrs
