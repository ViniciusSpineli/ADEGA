import socket

import flet as ft

# -----------------------------
# Configuração visual (tema)
# -----------------------------
COLOR_BG = "#0B0B0D"
COLOR_CARD = "#111317"
COLOR_GOLD = "#D4AF37"
COLOR_WINE = "#5A1A1D"
COLOR_TEXT = "#F2F2F2"
COLOR_MUTED = "#A7A7A7"
COLOR_INPUT_BG = "#1A1D23"
COLOR_BORDER = "#2A2F36"
FORM_WIDTH = 360

# Imagem configurável (pode trocar por asset local futuramente)
BACKGROUND_IMAGE_URL = "https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=1400&q=80"


class LoginView:
    def __init__(self, page: ft.Page):
        self.page = page

        # Campos de formulário
        self.email_field = ft.TextField(
            label="E-mail",
            hint_text="exemplo@adegadosix.com",
            keyboard_type=ft.KeyboardType.EMAIL,
            bgcolor=COLOR_INPUT_BG,
            border_color=COLOR_BORDER,
            focused_border_color=COLOR_GOLD,
            color=COLOR_TEXT,
            hint_style=ft.TextStyle(color="#7E7E7E", size=13),
            label_style=ft.TextStyle(color="#C9C9C9", size=13),
            text_size=14,
            border_radius=10,
            height=54,
            dense=True,
            width=FORM_WIDTH,
        )

        self.password_field = ft.TextField(
            hint_text="Digite sua senha",
            password=True,
            can_reveal_password=True,
            bgcolor=COLOR_INPUT_BG,
            border_color=COLOR_BORDER,
            focused_border_color=COLOR_GOLD,
            color=COLOR_TEXT,
            label_style=ft.TextStyle(color="#C9C9C9", size=13),
            text_size=14,
            border_radius=10,
            height=54,
            dense=True,
            width=FORM_WIDTH,
        )

        self.root = ft.Container(expand=True)

    def show_message(self, text: str, ok: bool = True):
        self.page.snack_bar = ft.SnackBar(
            content=ft.Text(text, color=COLOR_TEXT),
            bgcolor="#1F6D2D" if ok else "#7A1F1F",
            behavior=ft.SnackBarBehavior.FLOATING,
        )
        self.page.snack_bar.open = True
        self.page.update()

    def validate_login(self, e=None):
        email = (self.email_field.value or "").strip()
        senha = (self.password_field.value or "").strip()

        self.email_field.error_text = None
        self.password_field.error_text = None

        has_error = False
        if not email:
            self.email_field.error_text = "Informe o e-mail."
            has_error = True

        if not senha:
            self.password_field.error_text = "Informe a senha."
            has_error = True

        self.page.update()

        if has_error:
            self.show_message("Preencha os campos obrigatórios.", ok=False)
            return

        # TODO: Integração futura com API Django (autenticação)
        # Exemplo futuro: POST /api/login com email e senha.
        self.show_message("Login enviado para validação", ok=True)

    def build_left_panel(self) -> ft.Control:
        return ft.Container(
            expand=1,
            clip_behavior=ft.ClipBehavior.HARD_EDGE,
            border_radius=ft.BorderRadius(
                top_left=24,
                top_right=0,
                bottom_left=24,
                bottom_right=0,
            ),
            content=ft.Stack(
                expand=True,
                controls=[
                    ft.Image(
                        src=BACKGROUND_IMAGE_URL,
                        fit="cover",
                        expand=True,
                    ),
                    # Overlay escuro para visual sofisticado
                    ft.Container(
                        expand=True,
                        gradient=ft.LinearGradient(
                            begin=ft.Alignment(0, -1),
                            end=ft.Alignment(0, 1),
                            colors=[
                                "#A6000000",
                                "#C2000000",
                                "#DE000000",
                            ],
                        ),
                    ),
                    ft.Container(
                        alignment=ft.Alignment(-1, 1),
                        padding=ft.padding.only(left=44, right=36, bottom=42),
                        content=ft.Column(
                            spacing=18,
                            tight=True,
                            controls=[
                                ft.Text(
                                    "O tempo é o nosso\nmestre.",
                                    size=56,
                                    color=COLOR_GOLD,
                                    weight=ft.FontWeight.W_600,
                                    font_family="PlayfairDisplay",
                                    height=1.15,
                                ),
                                ft.Text(
                                    "Explore séculos de tradição engarrafados para os\npaladares mais exigentes.",
                                    size=18,
                                    color="#D8D8D8",
                                    height=1.45,
                                ),
                            ],
                        ),
                    ),
                ],
            ),
        )

    def build_login_form(self) -> ft.Control:
        logo = ft.Text(
            "ADEGA DO SIX",
            color=COLOR_GOLD,
            size=28,
            weight=ft.FontWeight.W_500,
            font_family="PlayfairDisplay",
        )

        line_decor = ft.Container(width=56, height=1, bgcolor=COLOR_GOLD)

        return ft.Container(
            expand=1,
            bgcolor=COLOR_CARD,
            border_radius=ft.BorderRadius(
                top_left=0,
                top_right=24,
                bottom_left=0,
                bottom_right=24,
            ),
            padding=ft.padding.symmetric(horizontal=58, vertical=52),
            content=ft.Column(
                alignment=ft.MainAxisAlignment.CENTER,
                horizontal_alignment=ft.CrossAxisAlignment.START,
                spacing=18,
                controls=[
                    logo,
                    line_decor,
                    ft.Text(
                        "Bem-vindo de volta",
                        size=38,
                        color=COLOR_TEXT,
                        font_family="PlayfairDisplay",
                        weight=ft.FontWeight.W_500,
                    ),
                    ft.Text(
                        "Acesse sua reserva particular e acompanhe seus rótulos.",
                        size=15,
                        color=COLOR_MUTED,
                    ),
                    ft.Container(height=8),
                    self.email_field,
                    ft.Row(
                        alignment=ft.MainAxisAlignment.SPACE_BETWEEN,
                        vertical_alignment=ft.CrossAxisAlignment.CENTER,
                        controls=[
                            ft.Text("Senha", size=13, color="#C9C9C9"),
                            ft.TextButton(
                                "Esqueci minha senha",
                                style=ft.ButtonStyle(
                                    color=COLOR_GOLD,
                                    overlay_color="#22D4AF37",
                                    padding=ft.padding.symmetric(horizontal=6, vertical=6),
                                ),
                            ),
                        ],
                    ),
                    self.password_field,
                    ft.ElevatedButton(
                        text="ENTRAR",
                        on_click=self.validate_login,
                        width=FORM_WIDTH,
                        height=52,
                        style=ft.ButtonStyle(
                            bgcolor=COLOR_WINE,
                            color=COLOR_GOLD,
                            elevation=0,
                            text_style=ft.TextStyle(size=14, weight=ft.FontWeight.W_700),
                            shape=ft.RoundedRectangleBorder(radius=10),
                        ),
                    ),
                    ft.Row(
                        vertical_alignment=ft.CrossAxisAlignment.CENTER,
                        controls=[
                            ft.Container(expand=True, height=1, bgcolor="#262A32"),
                            ft.Text("OU", size=12, color="#7F8794"),
                            ft.Container(expand=True, height=1, bgcolor="#262A32"),
                        ],
                    ),
                    ft.OutlinedButton(
                        on_click=lambda e: self.show_message("Login Google será integrado em breve.", ok=True),
                        width=FORM_WIDTH,
                        height=50,
                        style=ft.ButtonStyle(
                            side=ft.BorderSide(1, COLOR_BORDER),
                            bgcolor="#11141A",
                            color=COLOR_TEXT,
                            overlay_color="#12FFFFFF",
                            shape=ft.RoundedRectangleBorder(radius=10),
                        ),
                        content=ft.Row(
                            alignment=ft.MainAxisAlignment.CENTER,
                            spacing=10,
                            controls=[
                                ft.Text("G", size=20, weight=ft.FontWeight.W_700, color=COLOR_TEXT),
                                ft.Text(
                                    "ENTRAR COM CONTA GOOGLE",
                                    size=12,
                                    weight=ft.FontWeight.W_600,
                                    color="#D7D7D7",
                                ),
                            ],
                        ),
                    ),
                    ft.Container(height=6),
                    ft.Row(
                        alignment=ft.MainAxisAlignment.CENTER,
                        controls=[
                            ft.Text("Não possui acesso?", size=13, color=COLOR_MUTED),
                            ft.TextButton(
                                "Solicite o seu convite",
                                style=ft.ButtonStyle(
                                    color=COLOR_GOLD,
                                    padding=ft.padding.symmetric(horizontal=4, vertical=0),
                                ),
                            ),
                        ],
                    ),
                ],
            ),
        )

    def build_layout(self):
        card = ft.Container(
            width=980,
            height=680,
            border_radius=24,
            bgcolor=COLOR_CARD,
            shadow=ft.BoxShadow(
                spread_radius=0,
                blur_radius=36,
                color="#66000000",
                offset=ft.Offset(0, 14),
            ),
            content=ft.Row(
                spacing=0,
                controls=[
                    self.build_left_panel(),
                    self.build_login_form(),
                ],
            ),
        )

        self.root.content = ft.Container(
            expand=True,
            alignment=ft.Alignment(0, 0),
            content=ft.Column(
                alignment=ft.MainAxisAlignment.CENTER,
                horizontal_alignment=ft.CrossAxisAlignment.CENTER,
                controls=[card],
                scroll=ft.ScrollMode.ADAPTIVE,
            ),
            padding=20,
        )



def main(page: ft.Page):
    page.title = "ADEGA DO SIX - Login"
    page.bgcolor = COLOR_BG
    page.theme_mode = ft.ThemeMode.DARK

    # Fonte elegante para títulos (fallback automático se não carregar)
    page.fonts = {
        "PlayfairDisplay": "https://github.com/google/fonts/raw/main/ofl/playfairdisplay/PlayfairDisplay-Regular.ttf",
    }

    # Configuração de janela desktop
    if page.window is not None:
        page.window.width = 1000
        page.window.height = 790
        page.window.min_width = 940
        page.window.min_height = 740
        page.window.center()

    login_view = LoginView(page)
    login_view.build_layout()

    page.add(login_view.root)


def get_available_port(preferred_port: int = 8550) -> int:
    """Retorna a porta preferencial se estiver livre; senão usa uma porta dinâmica."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        if s.connect_ex(("127.0.0.1", preferred_port)) != 0:
            return preferred_port
    return 0


if __name__ == "__main__":
    ft.run(main, view=ft.AppView.WEB_BROWSER, port=get_available_port(8550))



