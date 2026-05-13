import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Input from '../components/Input';
// import api from '../services/api';

const BACKGROUND_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAs-5zIicbhQgK-sd_TFgJ_q-p4nsSdUeq5C15r0cmhuikEi6ladd6fuNBWTbCtjlwls1_7yxu7BH-LNlp2Zu8BuRYJhGYid-79pILKIfWIOJtmAeAip067YrfJww7t0BuYR1_enmez9RfyHlvJnh-4nFRiEiQEiMEOwkvQWl9oO33asC5vEuLTX0ZspwpBbfprHT3xE9QyJg4upMZqrc5_eR_QWJ6VVtXWHZSLmzzNPOWw8hI_bwzdwTeN4X9xZ77-AY9u9Ve0rn0';

const USUARIO_TESTE = 'ADMINISTRADOR';
const SENHA_TESTE = '12345';

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    login: '',
    senha: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const usuarioLogado = localStorage.getItem('usuarioLogado');
    if (usuarioLogado) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));

    if (errors[name] || errors.auth) {
      setErrors((previous) => ({ ...previous, [name]: '', auth: '' }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const newErrors = {};

    if (!formData.login.trim()) {
      newErrors.login = 'Informe o usuário.';
    }

    if (!formData.senha.trim()) {
      newErrors.senha = 'Informe a senha.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const usuarioValido = formData.login.trim().toUpperCase() === USUARIO_TESTE;
    const senhaValida = formData.senha === SENHA_TESTE;

    if (!usuarioValido || !senhaValida) {
      setErrors({ auth: 'Usuário ou senha inválidos.' });
      return;
    }

    // Futuramente:
    // const response = await api.post('/login/', { usuario: formData.login, senha: formData.senha });

    localStorage.setItem('usuarioLogado', USUARIO_TESTE);
    navigate('/dashboard');
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <article className="login-left" style={{ backgroundImage: `url(${BACKGROUND_IMAGE_URL})` }}>
          <div className="left-overlay" />

          <div className="left-content">
            <h1></h1>
            <p>

            </p>
          </div>
        </article>

        <article className="login-right">
          <div className="brand">ADEGA DO SIX</div>
          <div className="brand-line" />

          <h2>Bem-vindo de volta</h2>

          <form className="login-form" onSubmit={handleSubmit}>
            <Input
              id="login"
              label="Usuário"
              type="text"
              name="login"
              placeholder="Administrador"
              value={formData.login}
              onChange={handleChange}
              error={errors.login}
              autoComplete="username"
            />

            <Input
              id="senha"
              label="Senha"
              type="password"
              name="senha"
              placeholder="Digite sua senha"
              value={formData.senha}
              onChange={handleChange}
              error={errors.senha}
              autoComplete="current-password"
              actionText="Esqueci minha senha"
              onActionClick={() => {}}
            />

            {errors.auth ? <span className="error-text">{errors.auth}</span> : null}

            <Button type="submit" variant="primary" fullWidth>
              ENTRAR
            </Button>
          </form>
        </article>
      </section>
    </main>
  );
}

export default Login;
