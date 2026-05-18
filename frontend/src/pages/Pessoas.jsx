import {
  Bell,
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Save,
  Search,
  Upload,
  User,
  UserCircle2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';

const INITIAL_FORM_PESSOA = {
  nome_razao_social: '',
  nome_fantasia: '',
  tipo_pessoa: 'Jurídica',
  cpf_cnpj: '',
  rg_ie: '',
  eh_cliente: true,
  eh_fornecedor: false,
  eh_funcionario: false,
  eh_empresa: false,
  telefone: '',
  email: '',
  whatsapp: '',
  cep: '',
  endereco: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
  observacao: '',
  ativo: true,
  permite_fiado: false,
  recebe_notificacoes: true,
};

const CLASSIFICACOES = [
  { key: 'eh_cliente', label: 'Cliente' },
  { key: 'eh_fornecedor', label: 'Fornecedor' },
  { key: 'eh_funcionario', label: 'Funcionário' },
  { key: 'eh_empresa', label: 'Empresa' },
];

function onlyNumbers(value) {
  return String(value || '').replace(/\D/g, '');
}

function formatCPF(value) {
  const digits = onlyNumbers(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

function formatCNPJ(value) {
  const digits = onlyNumbers(value).slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

function formatCpfCnpj(value, tipoPessoa) {
  return tipoPessoa === 'Física' ? formatCPF(value) : formatCNPJ(value);
}

function formatRgFisica(value) {
  const digits = onlyNumbers(value).slice(0, 9);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}-${digits.slice(8, 9)}`;
}

function formatRgIe(value, tipoPessoa) {
  if (tipoPessoa === 'Física') return formatRgFisica(value);
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 20);
}

function formatPhone(value) {
  const digits = onlyNumbers(value).slice(0, 11);
  if (digits.length <= 2) return digits;

  const ddd = digits.slice(0, 2);
  const remaining = digits.slice(2);

  if (digits.length <= 10) {
    if (remaining.length <= 4) return `(${ddd}) ${remaining}`;
    return `(${ddd}) ${remaining.slice(0, 4)}-${remaining.slice(4)}`;
  }

  if (remaining.length <= 5) return `(${ddd}) ${remaining}`;
  return `(${ddd}) ${remaining.slice(0, 5)}-${remaining.slice(5)}`;
}

function formatCEP(value) {
  const digits = onlyNumbers(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function tipoPessoaToBackend(tipo) {
  return tipo === 'Física' ? 'FISICA' : 'JURIDICA';
}

function tipoPessoaToFrontend(tipo) {
  return tipo === 'FISICA' ? 'Física' : 'Jurídica';
}

function extractApiError(error) {
  const data = error?.response?.data;
  if (!data) return 'Erro de comunicação com o servidor.';

  if (typeof data === 'string') return data;
  if (Array.isArray(data)) return String(data[0] || 'Erro ao processar requisição.');

  const firstValue = Object.values(data)[0];
  if (Array.isArray(firstValue)) return String(firstValue[0]);
  return String(firstValue || 'Erro ao processar requisição.');
}

function mapPessoaToForm(pessoa) {
  const tipoPessoa = tipoPessoaToFrontend(pessoa?.tipo_pessoa);
  return {
    nome_razao_social: pessoa?.nome_razao_social || '',
    nome_fantasia: pessoa?.nome_fantasia || '',
    tipo_pessoa: tipoPessoa,
    cpf_cnpj: formatCpfCnpj(pessoa?.cpf_cnpj || '', tipoPessoa),
    rg_ie: formatRgIe(pessoa?.rg_ie || '', tipoPessoa),
    eh_cliente: Boolean(pessoa?.eh_cliente),
    eh_fornecedor: Boolean(pessoa?.eh_fornecedor),
    eh_funcionario: Boolean(pessoa?.eh_funcionario),
    eh_empresa: Boolean(pessoa?.eh_empresa),
    telefone: formatPhone(pessoa?.telefone || ''),
    email: String(pessoa?.email || '').replace(/\s/g, '').toLowerCase(),
    whatsapp: formatPhone(pessoa?.whatsapp || ''),
    cep: formatCEP(pessoa?.cep || ''),
    endereco: pessoa?.endereco || '',
    numero: pessoa?.numero || '',
    complemento: pessoa?.complemento || '',
    bairro: pessoa?.bairro || '',
    cidade: pessoa?.cidade || '',
    uf: (pessoa?.uf || '').toUpperCase(),
    observacao: pessoa?.observacao || '',
    ativo: Boolean(pessoa?.ativo),
    permite_fiado: Boolean(pessoa?.permite_fiado),
    recebe_notificacoes: Boolean(pessoa?.recebe_notificacoes),
  };
}

function Pessoas() {
  const searchWrapperRef = useRef(null);
  const pessoaFileInputRef = useRef(null);
  const lastCepLookupRef = useRef('');

  const [formPessoa, setFormPessoa] = useState(INITIAL_FORM_PESSOA);
  const [pessoas, setPessoas] = useState([]);
  const [buscaPessoa, setBuscaPessoa] = useState('');
  const [dropdownAberto, setDropdownAberto] = useState(false);
  const [pessoaSelecionadaId, setPessoaSelecionadaId] = useState(null);
  const [loadingPessoas, setLoadingPessoas] = useState(false);
  const [erroPessoa, setErroPessoa] = useState('');
  const [sucessoPessoa, setSucessoPessoa] = useState('');
  const [loadingCep, setLoadingCep] = useState(false);
  const [erroCep, setErroCep] = useState('');
  const [selectedPessoaImageFile, setSelectedPessoaImageFile] = useState(null);
  const [pessoaImagePreview, setPessoaImagePreview] = useState('');

  const carregarPessoas = useCallback(async (search = '') => {
    try {
      setLoadingPessoas(true);
      setErroPessoa('');
      const response = await api.get('/pessoas/', {
        params: search ? { search } : {},
      });

      const data = Array.isArray(response?.data) ? response.data : response?.data?.results || [];
      setPessoas(data);
    } catch (error) {
      console.error(error);
      setPessoas([]);
      setErroPessoa('Não foi possível carregar as pessoas.');
    } finally {
      setLoadingPessoas(false);
    }
  }, []);

  const buscarCep = useCallback(async (cepNumerico) => {
    try {
      setLoadingCep(true);
      setErroCep('');

      const response = await fetch(`https://viacep.com.br/ws/${cepNumerico}/json/`);
      const data = await response.json();

      if (data?.erro) {
        setErroCep('CEP não encontrado.');
        return;
      }

      setFormPessoa((previous) => ({
        ...previous,
        endereco: data?.logradouro || previous.endereco,
        bairro: data?.bairro || previous.bairro,
        cidade: data?.localidade || previous.cidade,
        uf: (data?.uf || previous.uf || '').toUpperCase().slice(0, 2),
        complemento: data?.complemento || previous.complemento,
      }));
    } catch (error) {
      console.error(error);
      setErroCep('Não foi possível consultar o CEP agora.');
    } finally {
      setLoadingCep(false);
    }
  }, []);

  useEffect(() => {
    carregarPessoas();
  }, [carregarPessoas]);

  useEffect(() => {
    if (!dropdownAberto) return undefined;

    const timer = setTimeout(() => {
      carregarPessoas(buscaPessoa.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [buscaPessoa, dropdownAberto, carregarPessoas]);

  useEffect(() => {
    const cepNumerico = onlyNumbers(formPessoa.cep);

    if (cepNumerico.length !== 8) {
      setLoadingCep(false);
      if (cepNumerico.length === 0) {
        setErroCep('');
        lastCepLookupRef.current = '';
      }
      return undefined;
    }

    if (lastCepLookupRef.current === cepNumerico) {
      return undefined;
    }

    const timer = setTimeout(() => {
      lastCepLookupRef.current = cepNumerico;
      buscarCep(cepNumerico);
    }, 400);

    return () => clearTimeout(timer);
  }, [formPessoa.cep, buscarCep]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target)) {
        setDropdownAberto(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setDropdownAberto(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pessoaImagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(pessoaImagePreview);
      }
    };
  }, [pessoaImagePreview]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'tipo_pessoa') {
      setFormPessoa((previous) => ({
        ...previous,
        tipo_pessoa: value,
        cpf_cnpj: formatCpfCnpj(previous.cpf_cnpj, value),
        rg_ie: formatRgIe(previous.rg_ie, value),
      }));
      if (erroPessoa) setErroPessoa('');
      if (sucessoPessoa) setSucessoPessoa('');
      return;
    }

    let parsedValue = value;

    if (name === 'cpf_cnpj') parsedValue = formatCpfCnpj(value, formPessoa.tipo_pessoa);
    if (name === 'rg_ie') parsedValue = formatRgIe(value, formPessoa.tipo_pessoa);
    if (name === 'telefone' || name === 'whatsapp') parsedValue = formatPhone(value);
    if (name === 'email') parsedValue = String(value || '').replace(/\s/g, '').toLowerCase();
    if (name === 'cep') parsedValue = formatCEP(value);
    if (name === 'uf') parsedValue = String(value || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);

    setFormPessoa((previous) => ({
      ...previous,
      [name]: parsedValue,
    }));

    if (name === 'cep') {
      setErroCep('');
    }

    if (erroPessoa) setErroPessoa('');
    if (sucessoPessoa) setSucessoPessoa('');
  };

  const handleCheckboxChange = (event) => {
    const { name, checked } = event.target;
    setFormPessoa((previous) => ({
      ...previous,
      [name]: checked,
    }));

    if (erroPessoa) setErroPessoa('');
    if (sucessoPessoa) setSucessoPessoa('');
  };

  const handlePessoaUploadClick = () => {
    pessoaFileInputRef.current?.click();
  };

  const handlePessoaImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setErroPessoa('Selecione uma imagem válida: PNG, JPG, JPEG ou WEBP.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    setPessoaImagePreview((previous) => {
      if (String(previous).startsWith('blob:')) {
        URL.revokeObjectURL(previous);
      }
      return objectUrl;
    });
    setSelectedPessoaImageFile(file);
    if (erroPessoa) setErroPessoa('');
  };

  const handleSelecionarPessoa = (pessoa) => {
    setPessoaSelecionadaId(pessoa?.id_pessoa ?? null);
    setBuscaPessoa(pessoa?.nome_razao_social || '');
    setFormPessoa(mapPessoaToForm(pessoa));
    setDropdownAberto(false);
    setErroPessoa('');
    setSucessoPessoa('');
    setErroCep('');
    setLoadingCep(false);
    lastCepLookupRef.current = onlyNumbers(pessoa?.cep || '');
    setSelectedPessoaImageFile(null);
    setPessoaImagePreview((previous) => {
      if (String(previous).startsWith('blob:')) {
        URL.revokeObjectURL(previous);
      }
      return '';
    });
    if (pessoaFileInputRef.current) pessoaFileInputRef.current.value = '';
  };

  const anyClassificacaoSelecionada = useMemo(
    () => CLASSIFICACOES.some((item) => Boolean(formPessoa[item.key])),
    [formPessoa],
  );

  const handleSalvarPessoa = async (event) => {
    event.preventDefault();

    if (!formPessoa.nome_razao_social.trim()) {
      setErroPessoa('Informe o nome/razão social.');
      setSucessoPessoa('');
      return;
    }

    if (!formPessoa.tipo_pessoa) {
      setErroPessoa('Selecione o tipo de pessoa.');
      setSucessoPessoa('');
      return;
    }

    if (!anyClassificacaoSelecionada) {
      setErroPessoa('Selecione ao menos uma classificação.');
      setSucessoPessoa('');
      return;
    }

    if (formPessoa.email.trim() && !isValidEmail(formPessoa.email.trim())) {
      setErroPessoa('Informe um e-mail válido.');
      setSucessoPessoa('');
      return;
    }

    const documentoNumerico = onlyNumbers(formPessoa.cpf_cnpj);
    if (documentoNumerico) {
      if (formPessoa.tipo_pessoa === 'Física' && documentoNumerico.length !== 11) {
        setErroPessoa('CPF deve conter 11 números.');
        setSucessoPessoa('');
        return;
      }
      if (formPessoa.tipo_pessoa === 'Jurídica' && documentoNumerico.length !== 14) {
        setErroPessoa('CNPJ deve conter 14 números.');
        setSucessoPessoa('');
        return;
      }
    }

    const cepNumerico = onlyNumbers(formPessoa.cep);
    if (cepNumerico && cepNumerico.length !== 8) {
      setErroPessoa('CEP deve conter 8 números.');
      setSucessoPessoa('');
      return;
    }

    if (formPessoa.uf.trim() && formPessoa.uf.trim().length !== 2) {
      setErroPessoa('UF deve conter 2 caracteres.');
      setSucessoPessoa('');
      return;
    }

    const payload = {
      nome_razao_social: formPessoa.nome_razao_social.trim(),
      nome_fantasia: formPessoa.nome_fantasia.trim(),
      tipo_pessoa: tipoPessoaToBackend(formPessoa.tipo_pessoa),
      cpf_cnpj: formPessoa.cpf_cnpj.trim(),
      rg_ie: formPessoa.rg_ie.trim(),
      eh_cliente: formPessoa.eh_cliente,
      eh_fornecedor: formPessoa.eh_fornecedor,
      eh_funcionario: formPessoa.eh_funcionario,
      eh_empresa: formPessoa.eh_empresa,
      telefone: formPessoa.telefone.trim(),
      email: formPessoa.email.trim().toLowerCase(),
      whatsapp: formPessoa.whatsapp.trim(),
      cep: formPessoa.cep.trim(),
      endereco: formPessoa.endereco.trim(),
      numero: formPessoa.numero.trim(),
      complemento: formPessoa.complemento.trim(),
      bairro: formPessoa.bairro.trim(),
      cidade: formPessoa.cidade.trim(),
      uf: formPessoa.uf.trim().toUpperCase(),
      observacao: formPessoa.observacao.trim(),
      ativo: formPessoa.ativo,
      permite_fiado: formPessoa.permite_fiado,
      recebe_notificacoes: formPessoa.recebe_notificacoes,
    };

    // Futuramente, para salvar imagem no backend, enviar como FormData.
    try {
      const response = pessoaSelecionadaId
        ? await api.put(`/pessoas/${pessoaSelecionadaId}/`, payload)
        : await api.post('/pessoas/', payload);

      const pessoaSalva = response?.data || null;
      const novoId = pessoaSalva?.id_pessoa || pessoaSelecionadaId;

      if (novoId) {
        setPessoaSelecionadaId(novoId);
      }

      if (pessoaSalva) {
        setFormPessoa(mapPessoaToForm(pessoaSalva));
        setBuscaPessoa(pessoaSalva.nome_razao_social || '');
        lastCepLookupRef.current = onlyNumbers(pessoaSalva.cep || '');
      }

      setErroPessoa('');
      setSucessoPessoa(pessoaSelecionadaId ? 'Pessoa atualizada com sucesso.' : 'Pessoa cadastrada com sucesso.');

      await carregarPessoas();
    } catch (error) {
      console.error(error);
      setSucessoPessoa('');
      setErroPessoa(extractApiError(error));
    }
  };

  const handleLimparPessoa = () => {
    setFormPessoa(INITIAL_FORM_PESSOA);
    setPessoaSelecionadaId(null);
    setBuscaPessoa('');
    setErroPessoa('');
    setSucessoPessoa('');
    setDropdownAberto(false);
    setLoadingCep(false);
    setErroCep('');
    lastCepLookupRef.current = '';
    setSelectedPessoaImageFile(null);
    setPessoaImagePreview((previous) => {
      if (String(previous).startsWith('blob:')) {
        URL.revokeObjectURL(previous);
      }
      return '';
    });
    if (pessoaFileInputRef.current) pessoaFileInputRef.current.value = '';
  };

  const handleCancelarPessoa = () => {
    handleLimparPessoa();
  };

  const tipoPessoaPreview = formPessoa.tipo_pessoa === 'Física' ? 'Pessoa Física' : 'Pessoa Jurídica';
  const nomePreview = formPessoa.nome_razao_social.trim() || 'Nova Pessoa';

  const tagsAtivas = useMemo(
    () => CLASSIFICACOES.filter((item) => Boolean(formPessoa[item.key])),
    [formPessoa],
  );

  const contatoPrincipal = formPessoa.telefone.trim() || formPessoa.email.trim() || 'Não informado';
  const localizacao = formPessoa.cidade.trim() && formPessoa.uf.trim()
    ? `${formPessoa.cidade.trim()} - ${formPessoa.uf.trim().toUpperCase()}`
    : 'Não informado';

  const IconPreview = formPessoa.tipo_pessoa === 'Jurídica' ? Building2 : User;

  const renderDropdownBusca = () => {
    if (!dropdownAberto) return null;

    if (loadingPessoas) {
      return <div className="product-search-empty">Carregando pessoas...</div>;
    }

    if (erroPessoa && !pessoas.length) {
      return <div className="product-search-empty">Não foi possível carregar as pessoas.</div>;
    }

    if (!pessoas.length && !buscaPessoa.trim()) {
      return <div className="product-search-empty">Nenhuma pessoa cadastrada.</div>;
    }

    if (!pessoas.length && buscaPessoa.trim()) {
      return <div className="product-search-empty">Nenhuma pessoa encontrada.</div>;
    }

    return (
      <div className="product-search-dropdown" role="listbox" aria-label="Lista de pessoas">
        {pessoas.map((pessoa) => {
          const selecionada = Number(pessoaSelecionadaId) === Number(pessoa?.id_pessoa);
          const linhaSecundaria = `CPF/CNPJ: ${pessoa?.cpf_cnpj || '-'} • Cidade: ${pessoa?.cidade || '-'} • Tipo: ${
            tipoPessoaToFrontend(pessoa?.tipo_pessoa)
          }`;

          return (
            <button
              key={pessoa?.id_pessoa}
              type="button"
              className={`product-search-option ${selecionada ? 'selected' : ''}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleSelecionarPessoa(pessoa)}
            >
              <span className="product-search-option-title">{pessoa?.nome_razao_social || 'Pessoa sem nome'}</span>
              <span className="product-search-option-meta">{linhaSecundaria}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="pessoas-page">
      <header className="pessoas-header">
        <div>
          <p className="pessoas-breadcrumb">CADASTROS / NOVA PESSOA</p>
          <h2 className="pessoas-title">Registro de Nova Pessoa</h2>
        </div>

        <div className="pessoas-title-row">
          <div className="product-search-combobox pessoas-search-combobox" ref={searchWrapperRef}>
            <div className="pessoas-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Buscar pessoas..."
                value={buscaPessoa}
                onFocus={() => setDropdownAberto(true)}
                onClick={() => setDropdownAberto(true)}
                onChange={(event) => {
                  setBuscaPessoa(event.target.value);
                  setDropdownAberto(true);
                  if (pessoaSelecionadaId) {
                    setPessoaSelecionadaId(null);
                  }
                }}
              />
            </div>
            {renderDropdownBusca()}
          </div>
          <button type="button" className="products-icon-btn" aria-label="Notificações">
            <Bell size={17} />
          </button>
          <button type="button" className="products-icon-btn" aria-label="Perfil do usuário">
            <UserCircle2 size={19} />
          </button>
        </div>
      </header>

      <section className="pessoas-actions">
        <button type="submit" form="pessoa-form" className="btn-product-save">
          <Save size={14} />
          Salvar Pessoa
        </button>
        <button type="button" className="btn-product-secondary" onClick={handleLimparPessoa}>
          Limpar
        </button>
        <button type="button" className="btn-product-ghost" onClick={handleCancelarPessoa}>
          Cancelar
        </button>
      </section>

      {sucessoPessoa ? <p className="product-feedback success">{sucessoPessoa}</p> : null}
      {erroPessoa ? <p className="product-feedback error">{erroPessoa}</p> : null}

      <form id="pessoa-form" className="pessoas-content" onSubmit={handleSalvarPessoa}>
        <div className="pessoas-form-column">
          <section className="pessoa-section-card">
            <h3 className="pessoa-section-title">Informações Básicas</h3>
            <div className="pessoa-form-grid">
              <div className="pessoa-field pessoa-field-full">
                <label htmlFor="nome_razao_social">Nome Completo / Razão Social</label>
                <input
                  id="nome_razao_social"
                  name="nome_razao_social"
                  type="text"
                  placeholder="Ex: Vinícola Reserva Especial LTDA"
                  value={formPessoa.nome_razao_social}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field pessoa-field-full">
                <label htmlFor="nome_fantasia">Nome Fantasia</label>
                <input
                  id="nome_fantasia"
                  name="nome_fantasia"
                  type="text"
                  placeholder="Ex: Adega Gran Reserva"
                  value={formPessoa.nome_fantasia}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="tipo_pessoa">Tipo de Pessoa</label>
                <select id="tipo_pessoa" name="tipo_pessoa" value={formPessoa.tipo_pessoa} onChange={handleChange}>
                  <option value="Física">Física</option>
                  <option value="Jurídica">Jurídica</option>
                </select>
              </div>

              <div className="pessoa-field">
                <label htmlFor="cpf_cnpj">CPF/CNPJ</label>
                <input
                  id="cpf_cnpj"
                  name="cpf_cnpj"
                  type="text"
                  placeholder="00.000.000/0000-00"
                  value={formPessoa.cpf_cnpj}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="rg_ie">RG/IE</label>
                <input
                  id="rg_ie"
                  name="rg_ie"
                  type="text"
                  placeholder="00.000.000-0"
                  value={formPessoa.rg_ie}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="pessoa-section-card">
            <h3 className="pessoa-section-title">Classificação</h3>
            <div className="pessoa-checkbox-card">
              {CLASSIFICACOES.map((item) => (
                <label key={item.key} className="status-check">
                  <input
                    type="checkbox"
                    name={item.key}
                    checked={Boolean(formPessoa[item.key])}
                    onChange={handleCheckboxChange}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="pessoa-section-card">
            <h3 className="pessoa-section-title">Contato e Endereço</h3>
            <div className="pessoa-form-grid pessoa-form-grid-contact">
              <div className="pessoa-field">
                <label htmlFor="telefone">Telefone</label>
                <input
                  id="telefone"
                  name="telefone"
                  type="text"
                  value={formPessoa.telefone}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="email">E-mail</label>
                <input id="email" name="email" type="email" value={formPessoa.email} onChange={handleChange} />
              </div>

              <div className="pessoa-field">
                <label htmlFor="whatsapp">WhatsApp</label>
                <input
                  id="whatsapp"
                  name="whatsapp"
                  type="text"
                  value={formPessoa.whatsapp}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="cep">CEP</label>
                <input id="cep" name="cep" type="text" value={formPessoa.cep} onChange={handleChange} />
                {loadingCep ? <small className="pessoa-cep-helper">Buscando CEP...</small> : null}
                {!loadingCep && erroCep ? <small className="pessoa-cep-helper pessoa-field-error">{erroCep}</small> : null}
              </div>

              <div className="pessoa-field pessoa-field-span-2">
                <label htmlFor="endereco">Endereço</label>
                <input
                  id="endereco"
                  name="endereco"
                  type="text"
                  value={formPessoa.endereco}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="numero">Número</label>
                <input id="numero" name="numero" type="text" value={formPessoa.numero} onChange={handleChange} />
              </div>

              <div className="pessoa-field pessoa-field-span-2">
                <label htmlFor="complemento">Complemento</label>
                <input
                  id="complemento"
                  name="complemento"
                  type="text"
                  value={formPessoa.complemento}
                  onChange={handleChange}
                />
              </div>

              <div className="pessoa-field">
                <label htmlFor="bairro">Bairro</label>
                <input id="bairro" name="bairro" type="text" value={formPessoa.bairro} onChange={handleChange} />
              </div>

              <div className="pessoa-field">
                <label htmlFor="cidade">Cidade</label>
                <input id="cidade" name="cidade" type="text" value={formPessoa.cidade} onChange={handleChange} />
              </div>

              <div className="pessoa-field">
                <label htmlFor="uf">UF</label>
                <input
                  id="uf"
                  name="uf"
                  type="text"
                  maxLength={2}
                  value={formPessoa.uf}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="pessoa-section-card">
            <h3 className="pessoa-section-title">Observações</h3>
            <div className="pessoa-field">
              <textarea
                id="observacao"
                name="observacao"
                rows="4"
                placeholder="Notas adicionais sobre o perfil da pessoa..."
                value={formPessoa.observacao}
                onChange={handleChange}
              />
            </div>
          </section>

          <section className="pessoa-section-card pessoa-status-card">
            <h3 className="pessoa-section-title">Status do Cadastro</h3>
            <div className="pessoa-status-grid">
              <label className="status-check">
                <input type="checkbox" name="ativo" checked={formPessoa.ativo} onChange={handleCheckboxChange} />
                <span>Cadastro Ativo</span>
              </label>
              <label className="status-check">
                <input
                  type="checkbox"
                  name="permite_fiado"
                  checked={formPessoa.permite_fiado}
                  onChange={handleCheckboxChange}
                />
                <span>Permite Venda Fiado</span>
              </label>
              <label className="status-check">
                <input
                  type="checkbox"
                  name="recebe_notificacoes"
                  checked={formPessoa.recebe_notificacoes}
                  onChange={handleCheckboxChange}
                />
                <span>Recebe Notificações</span>
              </label>
            </div>
          </section>
        </div>

        <aside className="pessoas-side-column">
          <article className="pessoa-preview-card">
            <div className="pessoa-avatar-block">
              <div className="pessoa-avatar">
                {pessoaImagePreview ? (
                  <img src={pessoaImagePreview} alt="Imagem da pessoa" className="pessoa-avatar-image" />
                ) : (
                  <IconPreview size={30} />
                )}
              </div>
              <button type="button" className="pessoa-upload-button" onClick={handlePessoaUploadClick}>
                <Upload size={14} />
                Subir imagem
              </button>
              <input
                ref={pessoaFileInputRef}
                type="file"
                className="hidden-file-input"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handlePessoaImageChange}
              />
            </div>
            <h4>{nomePreview}</h4>
            <p>{tipoPessoaPreview}</p>
            <div className="pessoa-tags">
              {tagsAtivas.length ? (
                tagsAtivas.map((item) => (
                  <span key={item.key} className="pessoa-tag">
                    {item.label}
                  </span>
                ))
              ) : (
                <span className="pessoa-tag pessoa-tag-muted">Sem classificação</span>
              )}
            </div>
            <span className="pessoa-preview-status">Novo Cadastro</span>
            {selectedPessoaImageFile ? <small className="preview-file-name">{selectedPessoaImageFile.name}</small> : null}
          </article>

          <article className="pessoa-summary-card">
            <h5>Resumo da Pessoa</h5>
            <ul>
              <li>
                <strong>Documento</strong>
                <span>{formPessoa.cpf_cnpj.trim() || 'Não informado'}</span>
              </li>
              <li>
                <strong>Contato principal</strong>
                <span>{contatoPrincipal}</span>
              </li>
              <li>
                <strong>Localização</strong>
                <span>{localizacao}</span>
              </li>
              <li>
                <strong>Situação</strong>
                <span>{formPessoa.ativo ? 'Ativo' : 'Inativo'}</span>
              </li>
            </ul>
          </article>

          <article className="pessoa-summary-card">
            <h5>Relacionamentos</h5>
            <div className="pessoa-relationship-list">
              {CLASSIFICACOES.map((item) => (
                <div
                  key={item.key}
                  className={`pessoa-relationship-item ${formPessoa[item.key] ? 'is-active' : ''}`}
                >
                  <span>{item.label}</span>
                  {formPessoa[item.key] ? <CheckCircle2 size={16} /> : null}
                </div>
              ))}
            </div>
          </article>

          <article className="pessoa-trust-card">
            <h5>Status de Confiabilidade</h5>
            <p>Excelente</p>
            <div className="pessoa-trust-bar">
              <span />
            </div>
            <div className="pessoa-trust-details">
              <span>
                <Phone size={14} />
                {formPessoa.telefone.trim() || 'Sem telefone'}
              </span>
              <span>
                <Mail size={14} />
                {formPessoa.email.trim() || 'Sem e-mail'}
              </span>
              <span>
                <MapPin size={14} />
                {localizacao}
              </span>
            </div>
          </article>
        </aside>
      </form>
    </div>
  );
}

export default Pessoas;
