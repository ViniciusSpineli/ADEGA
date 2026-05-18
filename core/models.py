from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import models, transaction
from django.db.models import DecimalField, F, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone


class Usuario(models.Model):
    class TipoUsuario(models.TextChoices):
        ADMIN = "ADMIN", "Administrador"
        GERENTE = "GERENTE", "Gerente"
        VENDEDOR = "VENDEDOR", "Vendedor"

    id_usuario = models.AutoField(primary_key=True, verbose_name="ID do usuário")
    nome = models.CharField(max_length=150, verbose_name="Nome")
    email = models.EmailField(unique=True, verbose_name="E-mail")
    senha = models.CharField(max_length=255, verbose_name="Senha")
    tipo_usuario = models.CharField(
        max_length=20,
        choices=TipoUsuario.choices,
        verbose_name="Tipo de usuário",
    )
    ativo = models.BooleanField(default=True, verbose_name="Ativo")
    data_cadastro = models.DateTimeField(auto_now_add=True, verbose_name="Data de cadastro")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualização")

    class Meta:
        db_table = "TAB_USUARIO"
        verbose_name = "Usuário"
        verbose_name_plural = "Usuários"

    def __str__(self):
        return f"{self.nome} ({self.email})"


class Pessoa(models.Model):
    class TipoPessoa(models.TextChoices):
        FISICA = "FISICA", "Pessoa F?sica"
        JURIDICA = "JURIDICA", "Pessoa Jur?dica"

    id_pessoa = models.AutoField(primary_key=True, verbose_name="ID da pessoa")
    nome_razao_social = models.CharField(max_length=200, verbose_name="Nome / Raz?o Social")
    nome_fantasia = models.CharField(
        max_length=200,
        null=True,
        blank=True,
        verbose_name="Nome fantasia",
    )
    tipo_pessoa = models.CharField(
        max_length=20,
        choices=TipoPessoa.choices,
        verbose_name="Tipo de pessoa",
    )
    cpf_cnpj = models.CharField(
        max_length=20,
        null=True,
        blank=True,
        verbose_name="CPF / CNPJ",
    )
    rg_ie = models.CharField(max_length=30, null=True, blank=True, verbose_name="RG / IE")
    telefone = models.CharField(max_length=20, null=True, blank=True, verbose_name="Telefone")
    email = models.EmailField(null=True, blank=True, verbose_name="E-mail")
    whatsapp = models.CharField(max_length=20, null=True, blank=True, verbose_name="WhatsApp")
    endereco = models.CharField(max_length=255, null=True, blank=True, verbose_name="Endere?o")
    numero = models.CharField(max_length=20, null=True, blank=True, verbose_name="N?mero")
    complemento = models.CharField(max_length=100, null=True, blank=True, verbose_name="Complemento")
    bairro = models.CharField(max_length=100, null=True, blank=True, verbose_name="Bairro")
    cidade = models.CharField(max_length=100, null=True, blank=True, verbose_name="Cidade")
    uf = models.CharField(max_length=2, null=True, blank=True, verbose_name="UF")
    cep = models.CharField(max_length=10, null=True, blank=True, verbose_name="CEP")
    eh_cliente = models.BooleanField(default=False, verbose_name="? cliente")
    eh_fornecedor = models.BooleanField(default=False, verbose_name="? fornecedor")
    eh_funcionario = models.BooleanField(default=False, verbose_name="? funcion?rio")
    eh_empresa = models.BooleanField(default=False, verbose_name="? empresa")
    observacao = models.TextField(null=True, blank=True, verbose_name="Observa??o")
    ativo = models.BooleanField(default=True, verbose_name="Ativo")
    permite_fiado = models.BooleanField(default=False, verbose_name="Permite fiado")
    recebe_notificacoes = models.BooleanField(default=True, verbose_name="Recebe notifica??es")
    data_cadastro = models.DateTimeField(auto_now_add=True, verbose_name="Data de cadastro")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualiza??o")

    class Meta:
        db_table = "TAB_PESSOA"
        verbose_name = "Pessoa"
        verbose_name_plural = "Pessoas"
        ordering = ["nome_razao_social"]

    def clean(self):
        super().clean()

        if not self.nome_razao_social or not self.nome_razao_social.strip():
            raise ValidationError({"nome_razao_social": "Nome/Raz?o Social ? obrigat?rio."})

        if not self.tipo_pessoa:
            raise ValidationError({"tipo_pessoa": "Tipo de pessoa ? obrigat?rio."})

        if self.tipo_pessoa not in {self.TipoPessoa.FISICA, self.TipoPessoa.JURIDICA}:
            raise ValidationError({"tipo_pessoa": "Tipo de pessoa deve ser FISICA ou JURIDICA."})

        if self.email:
            try:
                validate_email(self.email)
            except ValidationError as exc:
                raise ValidationError({"email": "Informe um e-mail v?lido."}) from exc

        if self.uf and len(self.uf.strip()) != 2:
            raise ValidationError({"uf": "UF deve conter exatamente 2 caracteres."})

        if not any([self.eh_cliente, self.eh_fornecedor, self.eh_funcionario, self.eh_empresa]):
            raise ValidationError(
                "Marque pelo menos uma classifica??o: Cliente, Fornecedor, Funcion?rio ou Empresa."
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nome_razao_social

class Item(models.Model):
    id_item = models.AutoField(primary_key=True, verbose_name="ID do item")
    descricao = models.CharField(max_length=200, verbose_name="Descrição")
    codigo_barras = models.CharField(
        max_length=50,
        null=True,
        blank=True,
        unique=True,
        verbose_name="Código de barras",
    )
    categoria = models.CharField(max_length=100, null=True, blank=True, verbose_name="Categoria")
    marca = models.CharField(max_length=100, null=True, blank=True, verbose_name="Marca")
    unidade_medida = models.CharField(max_length=20, default="UN", verbose_name="Unidade de medida")
    volume_ml = models.IntegerField(null=True, blank=True, verbose_name="Volume (ml)")
    preco_custo = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="Preço de custo",
    )
    preco_venda = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="Preço de venda",
    )
    estoque_atual = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        default=0,
        verbose_name="Estoque atual",
    )
    estoque_minimo = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        default=0,
        verbose_name="Estoque mínimo",
    )
    controla_estoque = models.BooleanField(default=True, verbose_name="Controla estoque")
    ativo = models.BooleanField(default=True, verbose_name="Ativo")
    data_cadastro = models.DateTimeField(auto_now_add=True, verbose_name="Data de cadastro")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualização")

    class Meta:
        db_table = "TAB_ITEM"
        verbose_name = "Item"
        verbose_name_plural = "Itens"

    def clean(self):
        super().clean()
        if self.preco_venda < self.preco_custo:
            raise ValidationError(
                {"preco_venda": "O preço de venda não pode ser menor que o preço de custo."}
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.descricao


class Produto(models.Model):
    id_produto = models.AutoField(primary_key=True, verbose_name="ID do produto")
    nome_produto = models.CharField(max_length=200, verbose_name="Nome do produto")
    categoria = models.CharField(max_length=100, verbose_name="Categoria")
    referencia = models.CharField(max_length=100, null=True, blank=True, verbose_name="Referencia")
    marca = models.CharField(max_length=100, null=True, blank=True, verbose_name="Marca")
    observacao = models.TextField(null=True, blank=True, verbose_name="Observacao")
    preco_custo = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Preco de custo",
    )
    preco_venda = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Preco de venda",
    )
    estoque_minimo = models.DecimalField(
        max_digits=12,
        decimal_places=3,
        default=0,
        verbose_name="Estoque minimo",
    )
    unidade_medida = models.CharField(max_length=20, default="UN", verbose_name="Unidade de medida")
    ativo = models.BooleanField(default=True, verbose_name="Ativo")
    controla_estoque = models.BooleanField(default=True, verbose_name="Controla estoque")
    data_cadastro = models.DateTimeField(auto_now_add=True, verbose_name="Data de cadastro")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualizacao")

    class Meta:
        db_table = "TAB_PRODUTO"
        verbose_name = "Produto"
        verbose_name_plural = "Produtos"

    def clean(self):
        super().clean()
        if not self.nome_produto or not self.nome_produto.strip():
            raise ValidationError({"nome_produto": "O nome do produto e obrigatorio."})
        if self.preco_custo < 0:
            raise ValidationError({"preco_custo": "O preco de custo nao pode ser negativo."})
        if self.preco_venda < 0:
            raise ValidationError({"preco_venda": "O preco de venda nao pode ser negativo."})
        if self.preco_venda < self.preco_custo:
            raise ValidationError({"preco_venda": "O preco de venda nao pode ser menor que o preco de custo."})
        if self.estoque_minimo < 0:
            raise ValidationError({"estoque_minimo": "O estoque minimo nao pode ser negativo."})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nome_produto


class Estoque(models.Model):
    id_estoque = models.AutoField(primary_key=True, verbose_name="ID do estoque")
    produto = models.OneToOneField(
        Produto,
        related_name="estoque",
        on_delete=models.CASCADE,
        verbose_name="Produto",
    )
    estoque_atual = models.DecimalField(
        max_digits=12,
        decimal_places=3,
        default=0,
        verbose_name="Estoque atual",
    )
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualizacao")

    class Meta:
        db_table = "TAB_ESTOQUE"
        verbose_name = "Estoque"
        verbose_name_plural = "Estoques"

    def clean(self):
        super().clean()
        if self.estoque_atual < 0:
            raise ValidationError({"estoque_atual": "O estoque atual nao pode ser negativo."})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.produto.nome_produto} - {self.estoque_atual}"


class OrdemCompra(models.Model):
    class StatusOrdemCompra(models.TextChoices):
        ABERTA = "ABERTA", "Aberta"
        FINALIZADA = "FINALIZADA", "Finalizada"
        CANCELADA = "CANCELADA", "Cancelada"

    id_ordem_compra = models.AutoField(primary_key=True, verbose_name="ID da ordem de compra")
    fornecedor = models.ForeignKey(
        Pessoa,
        related_name="ordens_compra",
        on_delete=models.PROTECT,
        verbose_name="Fornecedor",
    )
    data_emissao = models.DateField(verbose_name="Data de emissão")
    data_entrada = models.DateField(null=True, blank=True, verbose_name="Data de entrada")
    status = models.CharField(
        max_length=15,
        choices=StatusOrdemCompra.choices,
        default=StatusOrdemCompra.ABERTA,
        verbose_name="Status",
    )
    valor_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Valor total",
    )
    observacao = models.TextField(null=True, blank=True, verbose_name="Observação")
    usuario_cadastro = models.ForeignKey(
        Usuario,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        verbose_name="Usuário de cadastro",
    )
    data_cadastro = models.DateTimeField(auto_now_add=True, verbose_name="Data de cadastro")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualização")

    class Meta:
        db_table = "TAB_ORDEM_COMPRA"
        verbose_name = "Ordem de Compra"
        verbose_name_plural = "Ordens de Compra"

    def clean(self):
        super().clean()
        if not self.fornecedor:
            raise ValidationError({"fornecedor": "A ordem de compra deve ter um fornecedor."})
        if self.fornecedor and not self.fornecedor.eh_fornecedor:
            raise ValidationError({"fornecedor": "A pessoa informada não é um fornecedor."})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def calcular_total(self, salvar=True):
        total = self.itens.aggregate(
            total=Coalesce(
                Sum("valor_total"),
                Decimal("0.00"),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            )
        )["total"]
        self.valor_total = total
        if salvar and self.pk:
            self.save(update_fields=["valor_total", "data_atualizacao"])
        return total

    def finalizar(self):
        with transaction.atomic():
            ordem = OrdemCompra.objects.select_for_update().get(pk=self.pk)

            if ordem.status == OrdemCompra.StatusOrdemCompra.FINALIZADA:
                raise ValidationError("Esta ordem de compra já foi finalizada.")
            if ordem.status == OrdemCompra.StatusOrdemCompra.CANCELADA:
                raise ValidationError("Não é possível finalizar uma ordem de compra cancelada.")

            itens = list(ordem.itens.select_related("item").select_for_update())
            if not itens:
                raise ValidationError("Não é possível finalizar ordem de compra sem itens.")

            for oc_item in itens:
                produto = oc_item.item
                produto.estoque_atual = produto.estoque_atual + oc_item.quantidade
                produto.save(update_fields=["estoque_atual", "data_atualizacao"])

            ordem.calcular_total(salvar=False)
            ordem.status = OrdemCompra.StatusOrdemCompra.FINALIZADA
            if not ordem.data_entrada:
                ordem.data_entrada = timezone.localdate()
            ordem.save(
                update_fields=[
                    "status",
                    "data_entrada",
                    "valor_total",
                    "data_atualizacao",
                ]
            )
            self.status = ordem.status
            self.data_entrada = ordem.data_entrada
            self.valor_total = ordem.valor_total

    def __str__(self):
        return f"OC #{self.id_ordem_compra} - {self.fornecedor.nome_razao_social}"


class OrdemCompraItem(models.Model):
    id_oc_item = models.AutoField(primary_key=True, verbose_name="ID do item da ordem de compra")
    ordem_compra = models.ForeignKey(
        OrdemCompra,
        related_name="itens",
        on_delete=models.CASCADE,
        verbose_name="Ordem de compra",
    )
    item = models.ForeignKey(Item, on_delete=models.PROTECT, verbose_name="Item")
    quantidade = models.DecimalField(max_digits=10, decimal_places=3, verbose_name="Quantidade")
    valor_unitario = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        verbose_name="Valor unitário",
    )
    valor_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Valor total",
    )

    class Meta:
        db_table = "TAB_OC_ITEM"
        verbose_name = "Item da Ordem de Compra"
        verbose_name_plural = "Itens da Ordem de Compra"

    def clean(self):
        super().clean()
        if self.quantidade <= 0:
            raise ValidationError({"quantidade": "A quantidade deve ser maior que zero."})
        if self.valor_unitario < 0:
            raise ValidationError({"valor_unitario": "O valor unitário deve ser maior ou igual a zero."})
        self.valor_total = self.quantidade * self.valor_unitario

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)
        if self.ordem_compra_id:
            self.ordem_compra.calcular_total()

    def delete(self, *args, **kwargs):
        ordem = self.ordem_compra
        super().delete(*args, **kwargs)
        if ordem:
            ordem.calcular_total()

    def __str__(self):
        return f"{self.item.descricao} - Qtd: {self.quantidade}"


class PedidoVenda(models.Model):
    class StatusPedidoVenda(models.TextChoices):
        ABERTO = "ABERTO", "Aberto"
        FINALIZADO = "FINALIZADO", "Finalizado"
        CANCELADO = "CANCELADO", "Cancelado"

    id_pedido_venda = models.AutoField(primary_key=True, verbose_name="ID do pedido de venda")
    cliente = models.ForeignKey(
        Pessoa,
        null=True,
        blank=True,
        related_name="pedidos_venda",
        on_delete=models.PROTECT,
        verbose_name="Cliente",
    )
    data_venda = models.DateTimeField(auto_now_add=True, verbose_name="Data da venda")
    status = models.CharField(
        max_length=15,
        choices=StatusPedidoVenda.choices,
        default=StatusPedidoVenda.ABERTO,
        verbose_name="Status",
    )
    valor_produtos = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Valor dos produtos",
    )
    valor_desconto = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Desconto no pedido",
    )
    valor_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Valor total",
    )
    usuario_venda = models.ForeignKey(
        Usuario,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        verbose_name="Usuário da venda",
    )
    observacao = models.TextField(null=True, blank=True, verbose_name="Observação")
    data_atualizacao = models.DateTimeField(auto_now=True, verbose_name="Data de atualização")

    class Meta:
        db_table = "TAB_PEDIDO_VENDA"
        verbose_name = "Pedido de Venda"
        verbose_name_plural = "Pedidos de Venda"

    def clean(self):
        super().clean()
        if self.cliente and not self.cliente.eh_cliente:
            raise ValidationError({"cliente": "A pessoa informada não está marcada como cliente."})
        if self.valor_desconto < 0:
            raise ValidationError({"valor_desconto": "O desconto do pedido não pode ser negativo."})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def calcular_total(self, salvar=True):
        agregados = self.itens.aggregate(
            valor_produtos=Coalesce(
                Sum(
                    F("quantidade") * F("valor_unitario"),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                ),
                Decimal("0.00"),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
            valor_itens=Coalesce(
                Sum("valor_total"),
                Decimal("0.00"),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ),
        )
        self.valor_produtos = agregados["valor_produtos"]
        self.valor_total = agregados["valor_itens"] - (self.valor_desconto or Decimal("0.00"))

        if self.valor_total < 0:
            raise ValidationError("O valor total do pedido não pode ficar negativo.")

        if salvar and self.pk:
            self.save(update_fields=["valor_produtos", "valor_total", "data_atualizacao"])
        return self.valor_total

    def finalizar(self):
        with transaction.atomic():
            pedido = PedidoVenda.objects.select_for_update().get(pk=self.pk)

            if pedido.status == PedidoVenda.StatusPedidoVenda.FINALIZADO:
                raise ValidationError("Este pedido de venda já foi finalizado.")
            if pedido.status == PedidoVenda.StatusPedidoVenda.CANCELADO:
                raise ValidationError("Não é possível finalizar um pedido cancelado.")

            itens = list(pedido.itens.select_related("item").select_for_update())
            if not itens:
                raise ValidationError("Não é possível finalizar venda sem itens.")

            # Valida o estoque antes de iniciar a baixa.
            for pv_item in itens:
                produto = pv_item.item
                if produto.controla_estoque and produto.estoque_atual < pv_item.quantidade:
                    raise ValidationError(
                        f"Estoque insuficiente para o item '{produto.descricao}'. "
                        f"Disponível: {produto.estoque_atual} | Solicitado: {pv_item.quantidade}."
                    )

            for pv_item in itens:
                produto = pv_item.item
                if produto.controla_estoque:
                    produto.estoque_atual = produto.estoque_atual - pv_item.quantidade
                    produto.save(update_fields=["estoque_atual", "data_atualizacao"])

            pedido.calcular_total(salvar=False)
            pedido.status = PedidoVenda.StatusPedidoVenda.FINALIZADO
            pedido.save(update_fields=["status", "valor_produtos", "valor_total", "data_atualizacao"])
            self.status = pedido.status
            self.valor_produtos = pedido.valor_produtos
            self.valor_total = pedido.valor_total

    def cancelar(self):
        with transaction.atomic():
            pedido = PedidoVenda.objects.select_for_update().get(pk=self.pk)

            if pedido.status == PedidoVenda.StatusPedidoVenda.CANCELADO:
                raise ValidationError("Este pedido de venda já está cancelado.")

            itens = list(pedido.itens.select_related("item").select_for_update())

            if pedido.status == PedidoVenda.StatusPedidoVenda.FINALIZADO:
                for pv_item in itens:
                    produto = pv_item.item
                    if produto.controla_estoque:
                        produto.estoque_atual = produto.estoque_atual + pv_item.quantidade
                        produto.save(update_fields=["estoque_atual", "data_atualizacao"])

            pedido.status = PedidoVenda.StatusPedidoVenda.CANCELADO
            pedido.save(update_fields=["status", "data_atualizacao"])
            self.status = pedido.status

    def __str__(self):
        return f"PV #{self.id_pedido_venda}"


class PedidoVendaItem(models.Model):
    id_pv_item = models.AutoField(primary_key=True, verbose_name="ID do item do pedido de venda")
    pedido_venda = models.ForeignKey(
        PedidoVenda,
        related_name="itens",
        on_delete=models.CASCADE,
        verbose_name="Pedido de venda",
    )
    item = models.ForeignKey(Item, on_delete=models.PROTECT, verbose_name="Item")
    quantidade = models.DecimalField(max_digits=10, decimal_places=3, verbose_name="Quantidade")
    valor_unitario = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        verbose_name="Valor unitário",
    )
    valor_desconto = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="Desconto",
    )
    valor_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        verbose_name="Valor total",
    )

    class Meta:
        db_table = "TAB_PV_ITEM"
        verbose_name = "Item do Pedido de Venda"
        verbose_name_plural = "Itens do Pedido de Venda"

    def clean(self):
        super().clean()
        if self.quantidade <= 0:
            raise ValidationError({"quantidade": "A quantidade deve ser maior que zero."})
        if self.valor_unitario < 0:
            raise ValidationError({"valor_unitario": "O valor unitário deve ser maior ou igual a zero."})
        if self.valor_desconto < 0:
            raise ValidationError({"valor_desconto": "O valor de desconto não pode ser negativo."})

        self.valor_total = (self.quantidade * self.valor_unitario) - self.valor_desconto
        if self.valor_total < 0:
            raise ValidationError({"valor_total": "O valor total não pode ficar negativo."})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)
        if self.pedido_venda_id:
            self.pedido_venda.calcular_total()

    def delete(self, *args, **kwargs):
        pedido = self.pedido_venda
        super().delete(*args, **kwargs)
        if pedido:
            pedido.calcular_total()

    def __str__(self):
        return f"{self.item.descricao} - Qtd: {self.quantidade}"
