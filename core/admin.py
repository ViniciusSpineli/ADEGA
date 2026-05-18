from django.contrib import admin
from django.core.exceptions import ValidationError

from .models import (
    Estoque,
    Item,
    OrdemCompra,
    OrdemCompraItem,
    PedidoVenda,
    PedidoVendaItem,
    Pessoa,
    Produto,
    Usuario,
)


@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ("id_usuario", "nome", "email", "tipo_usuario", "ativo", "data_cadastro")
    search_fields = ("nome", "email")
    list_filter = ("tipo_usuario", "ativo", "data_cadastro")
    readonly_fields = ("data_cadastro", "data_atualizacao")


@admin.register(Pessoa)
class PessoaAdmin(admin.ModelAdmin):
    list_display = (
        "id_pessoa",
        "nome_razao_social",
        "tipo_pessoa",
        "cpf_cnpj",
        "telefone",
        "email",
        "cidade",
        "uf",
        "ativo",
    )
    search_fields = ("nome_razao_social", "nome_fantasia", "cpf_cnpj", "telefone", "email", "cidade")
    list_filter = ("tipo_pessoa", "eh_cliente", "eh_fornecedor", "eh_funcionario", "eh_empresa", "ativo", "uf")
    readonly_fields = ("data_cadastro", "data_atualizacao")
    fieldsets = (
        (
            "Informacoes basicas",
            {
                "fields": (
                    "nome_razao_social",
                    "nome_fantasia",
                    "tipo_pessoa",
                    "cpf_cnpj",
                    "rg_ie",
                )
            },
        ),
        (
            "Classificacao",
            {"fields": ("eh_cliente", "eh_fornecedor", "eh_funcionario", "eh_empresa")},
        ),
        (
            "Contato",
            {"fields": ("telefone", "email", "whatsapp")},
        ),
        (
            "Endereco",
            {"fields": ("cep", "endereco", "numero", "complemento", "bairro", "cidade", "uf")},
        ),
        (
            "Observacoes e status",
            {
                "fields": (
                    "observacao",
                    "ativo",
                    "permite_fiado",
                    "recebe_notificacoes",
                    "data_cadastro",
                    "data_atualizacao",
                )
            },
        ),
    )


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = (
        "id_item",
        "descricao",
        "categoria",
        "marca",
        "preco_custo",
        "preco_venda",
        "estoque_atual",
        "ativo",
    )
    search_fields = ("descricao", "codigo_barras", "categoria", "marca")
    list_filter = ("categoria", "marca", "controla_estoque", "ativo")
    readonly_fields = ("data_cadastro", "data_atualizacao")


@admin.register(Produto)
class ProdutoAdmin(admin.ModelAdmin):
    list_display = (
        "id_produto",
        "nome_produto",
        "categoria",
        "marca",
        "preco_custo",
        "preco_venda",
        "estoque_minimo",
        "ativo",
        "controla_estoque",
    )
    search_fields = ("nome_produto", "categoria", "marca", "referencia")
    list_filter = ("categoria", "ativo", "controla_estoque")
    readonly_fields = ("data_cadastro", "data_atualizacao")


@admin.register(Estoque)
class EstoqueAdmin(admin.ModelAdmin):
    list_display = ("produto", "estoque_atual", "data_atualizacao")
    search_fields = ("produto__nome_produto",)
    readonly_fields = ("data_atualizacao",)


class OrdemCompraItemInline(admin.TabularInline):
    model = OrdemCompraItem
    extra = 1
    fields = ("item", "quantidade", "valor_unitario", "valor_total")
    readonly_fields = ("valor_total",)


@admin.register(OrdemCompra)
class OrdemCompraAdmin(admin.ModelAdmin):
    list_display = (
        "id_ordem_compra",
        "fornecedor",
        "data_emissao",
        "data_entrada",
        "status",
        "valor_total",
        "usuario_cadastro",
    )
    search_fields = ("id_ordem_compra", "fornecedor__nome_razao_social", "fornecedor__cpf_cnpj")
    list_filter = ("status", "data_emissao", "data_entrada")
    readonly_fields = ("valor_total", "data_cadastro", "data_atualizacao")
    inlines = [OrdemCompraItemInline]
    actions = ("finalizar_ordens_compra",)

    @admin.action(description="Finalizar ordens de compra selecionadas")
    def finalizar_ordens_compra(self, request, queryset):
        total_finalizadas = 0
        for ordem in queryset:
            try:
                ordem.finalizar()
                total_finalizadas += 1
            except ValidationError as erro:
                self.message_user(
                    request,
                    f"OC #{ordem.id_ordem_compra}: {erro}",
                    level="ERROR",
                )
        if total_finalizadas:
            self.message_user(
                request,
                f"{total_finalizadas} ordem(ns) de compra finalizada(s) com sucesso.",
                level="SUCCESS",
            )


@admin.register(OrdemCompraItem)
class OrdemCompraItemAdmin(admin.ModelAdmin):
    list_display = ("id_oc_item", "ordem_compra", "item", "quantidade", "valor_unitario", "valor_total")
    search_fields = ("ordem_compra__id_ordem_compra", "item__descricao")
    list_filter = ("ordem_compra__status",)
    readonly_fields = ("valor_total",)


class PedidoVendaItemInline(admin.TabularInline):
    model = PedidoVendaItem
    extra = 1
    fields = ("item", "quantidade", "valor_unitario", "valor_desconto", "valor_total")
    readonly_fields = ("valor_total",)


@admin.register(PedidoVenda)
class PedidoVendaAdmin(admin.ModelAdmin):
    list_display = (
        "id_pedido_venda",
        "cliente",
        "data_venda",
        "status",
        "valor_produtos",
        "valor_desconto",
        "valor_total",
        "usuario_venda",
    )
    search_fields = ("id_pedido_venda", "cliente__nome_razao_social", "cliente__cpf_cnpj")
    list_filter = ("status", "data_venda")
    readonly_fields = ("data_venda", "valor_produtos", "valor_total", "data_atualizacao")
    inlines = [PedidoVendaItemInline]
    actions = ("finalizar_pedidos_venda", "cancelar_pedidos_venda")

    @admin.action(description="Finalizar pedidos de venda selecionados")
    def finalizar_pedidos_venda(self, request, queryset):
        total_finalizados = 0
        for pedido in queryset:
            try:
                pedido.finalizar()
                total_finalizados += 1
            except ValidationError as erro:
                self.message_user(
                    request,
                    f"PV #{pedido.id_pedido_venda}: {erro}",
                    level="ERROR",
                )
        if total_finalizados:
            self.message_user(
                request,
                f"{total_finalizados} pedido(s) de venda finalizado(s) com sucesso.",
                level="SUCCESS",
            )

    @admin.action(description="Cancelar pedidos de venda selecionados")
    def cancelar_pedidos_venda(self, request, queryset):
        total_cancelados = 0
        for pedido in queryset:
            try:
                pedido.cancelar()
                total_cancelados += 1
            except ValidationError as erro:
                self.message_user(
                    request,
                    f"PV #{pedido.id_pedido_venda}: {erro}",
                    level="ERROR",
                )
        if total_cancelados:
            self.message_user(
                request,
                f"{total_cancelados} pedido(s) de venda cancelado(s) com sucesso.",
                level="SUCCESS",
            )


@admin.register(PedidoVendaItem)
class PedidoVendaItemAdmin(admin.ModelAdmin):
    list_display = (
        "id_pv_item",
        "pedido_venda",
        "item",
        "quantidade",
        "valor_unitario",
        "valor_desconto",
        "valor_total",
    )
    search_fields = ("pedido_venda__id_pedido_venda", "item__descricao")
    list_filter = ("pedido_venda__status",)
    readonly_fields = ("valor_total",)
