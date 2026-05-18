import {
  ClipboardCheck,
  CreditCard,
  FileText,
  PackageCheck,
  Plus,
  Save,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';

const FORMAS_PAGAMENTO = [
  'Dinheiro',
  'PIX',
  'Cartão de Débito',
  'Cartão de Crédito',
  'Boleto Bancário',
  'Transferência',
  'A prazo',
];

const PARCELAMENTOS = ['À vista', '2x', '3x', '4x', '5x', '6x', '12x'];
const UNIDADES_MEDIDA = ['UN', 'CX', 'KG', 'G', 'L', 'ML', 'M', 'M2', 'M3', 'PC', 'FD', 'LT', 'DZ'];

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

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

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function tipoPessoaToBackend(tipoPessoa) {
  return tipoPessoa === 'Física' ? 'FISICA' : 'JURIDICA';
}

function formatCurrencyBR(value) {
  const parsed = Number(value || 0);
  return parsed.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatCurrencyBRL(value) {
  const parsed = Number(value || 0);
  return parsed.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function parseCurrencyBR(value) {
  if (value === null || value === undefined || value === '') return 0;
  const normalized = String(value).replace(/\./g, '').replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseDecimalBR(value) {
  if (value === null || value === undefined || value === '') return 0;
  const raw = String(value).replace(/[^\d,.-]/g, '');
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatQuantity2BR(value) {
  const parsed = Number(value || 0);
  return parsed.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseDecimal(value) {
  if (value === null || value === undefined || value === '') return 0;
  const normalized = String(value).replace(',', '.').replace(/[^\d.-]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrencyInput(value) {
  const onlyNumeric = String(value || '').replace(/\D/g, '');
  if (!onlyNumeric) return '';
  const numericValue = Number(onlyNumeric) / 100;
  return formatCurrencyBR(numericValue);
}

function sanitizeQuantityInput(value) {
  const cleaned = String(value || '').replace(/[^\d.,]/g, '');
  if (!cleaned) return '';

  const withoutDots = cleaned.replace(/\./g, ',');
  const [integerPart, ...decimalParts] = withoutDots.split(',');
  const decimalPart = decimalParts.join('').slice(0, 2);

  if (decimalPart.length > 0) {
    return `${integerPart},${decimalPart}`;
  }
  return integerPart;
}

function formatDateBR(value) {
  if (!value) return '-';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

const INITIAL_FORM = {
  numero_nota: '',
  serie: '001',
  data_emissao: getTodayDate(),
  fornecedor_id: '',
  forma_pagamento: 'PIX',
  parcelamento: 'À vista',
  data_vencimento: '',
  conferido_fisicamente: false,
  etiquetado: false,
  liberado_venda: false,
  observacao_lote: '',
};

const INITIAL_FORNECEDOR_FORM = {
  nome_razao_social: '',
  tipo_pessoa: 'Jurídica',
  cpf_cnpj: '',
  telefone: '',
  email: '',
};

function EntradaMercadoria() {
  const nextRowIdRef = useRef(1);
  const itensCardRef = useRef(null);
  const produtoTriggerRefs = useRef([]);
  const produtoDropdownRef = useRef(null);
  const produtoSearchInputRef = useRef(null);

  const [formEntrada, setFormEntrada] = useState(INITIAL_FORM);
  const [itens, setItens] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [fornecedores, setFornecedores] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [fornecedorModalOpen, setFornecedorModalOpen] = useState(false);
  const [fornecedorForm, setFornecedorForm] = useState(INITIAL_FORNECEDOR_FORM);
  const [fornecedorErro, setFornecedorErro] = useState('');
  const [salvandoFornecedor, setSalvandoFornecedor] = useState(false);

  const [produtoDropdownAbertoIndex, setProdutoDropdownAbertoIndex] = useState(null);
  const [produtoSearchTerm, setProdutoSearchTerm] = useState('');
  const [produtoDropdownPosition, setProdutoDropdownPosition] = useState({ top: 0, left: 0, width: 900 });

  const carregarProximoNumeroNota = useCallback(async () => {
    try {
      const response = await api.get('/ordens-compra/proximo-numero/');
      const proximoNumero = response?.data?.proximo_numero ?? 1;
      setFormEntrada((previous) => ({
        ...previous,
        numero_nota: String(proximoNumero),
      }));
    } catch (error) {
      console.warn('Endpoint de próximo número ainda não existe. Usando 1.', error);
      setFormEntrada((previous) => ({
        ...previous,
        numero_nota: '1',
      }));
    }
  }, []);

  const carregarProdutos = useCallback(async () => {
    try {
      setLoadingProdutos(true);
      const response = await api.get('/produtos/');
      const payload = response?.data;
      const lista = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
      setProdutos(lista);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      setProdutos([]);
    } finally {
      setLoadingProdutos(false);
    }
  }, []);

  const carregarFornecedores = useCallback(async () => {
    try {
      const response = await api.get('/pessoas/', {
        params: { search: '', eh_fornecedor: true },
      });
      const payload = response?.data;
      const lista = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
      const filtrados = lista.filter((pessoa) => Boolean(pessoa?.eh_fornecedor));
      setFornecedores(filtrados);
      return filtrados;
    } catch (error) {
      console.error('Erro ao carregar fornecedores:', error);
      setFornecedores([]);
      return [];
    }
  }, []);

  useEffect(() => {
    carregarProximoNumeroNota();
    carregarProdutos();
    carregarFornecedores();
  }, [carregarFornecedores, carregarProdutos, carregarProximoNumeroNota]);

  const fecharDropdownProduto = useCallback(() => {
    setProdutoDropdownAbertoIndex(null);
    setProdutoSearchTerm('');
  }, []);

  const atualizarPosicaoDropdownProduto = useCallback(
    (targetIndex = produtoDropdownAbertoIndex) => {
      if (targetIndex === null) return;
      const cardElement = itensCardRef.current;
      const triggerElement = produtoTriggerRefs.current[targetIndex];
      if (!cardElement || !triggerElement) return;

      const cardRect = cardElement.getBoundingClientRect();
      const triggerRect = triggerElement.getBoundingClientRect();
      const top = Math.max(0, triggerRect.bottom - cardRect.top + 8);
      const width = Math.min(1000, Math.max(320, cardRect.width - 12));
      const triggerLeft = Math.max(0, triggerRect.left - cardRect.left);
      const maxLeft = Math.max(0, cardRect.width - width);
      const left = Math.min(triggerLeft, maxLeft);

      setProdutoDropdownPosition({ top, left, width });
    },
    [produtoDropdownAbertoIndex],
  );

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest('.entrada-product-dropdown-panel') && !event.target.closest('.entrada-product-trigger')) {
        fecharDropdownProduto();
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        fecharDropdownProduto();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [fecharDropdownProduto]);

  useEffect(() => {
    if (produtoDropdownAbertoIndex === null) return;
    atualizarPosicaoDropdownProduto(produtoDropdownAbertoIndex);

    const focusTimer = setTimeout(() => {
      produtoSearchInputRef.current?.focus();
    }, 0);

    const handleReposition = () => atualizarPosicaoDropdownProduto(produtoDropdownAbertoIndex);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [produtoDropdownAbertoIndex, atualizarPosicaoDropdownProduto]);

  const handleChangeEntrada = (event) => {
    const { name, type, value, checked } = event.target;
    setFormEntrada((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (feedback.text) {
      setFeedback({ type: '', text: '' });
    }
  };

  const handleAdicionarItem = () => {
    const rowId = nextRowIdRef.current;
    nextRowIdRef.current += 1;

    setItens((previous) => [
      ...previous,
      {
        row_id: rowId,
        produto_id: '',
        produto_busca: '',
        nome_produto: '',
        referencia: '',
        marca: '',
        categoria: '',
        unidade_medida: 'UN',
        quantidade: '1,00',
        valor_unitario: '',
      },
    ]);
    const novoIndex = itens.length;
    setProdutoDropdownAbertoIndex(novoIndex);
    setProdutoSearchTerm('');
  };

  const handleRemoverItem = (index) => {
    setItens((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
    if (produtoDropdownAbertoIndex === index) {
      fecharDropdownProduto();
    } else if (produtoDropdownAbertoIndex !== null && produtoDropdownAbertoIndex > index) {
      setProdutoDropdownAbertoIndex((previous) => (previous === null ? null : previous - 1));
    }
  };

  const handleSelecionarProduto = (index, produto) => {
    setItens((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        return {
          ...item,
          produto_id: String(produto?.id_produto || ''),
          produto_busca: produto?.nome_produto || '',
          nome_produto: produto?.nome_produto || '',
          referencia: produto?.referencia || '',
          marca: produto?.marca || '',
          categoria: produto?.categoria || '',
          unidade_medida: produto?.unidade_medida || item.unidade_medida || 'UN',
          valor_unitario: produto?.preco_custo
            ? formatCurrencyBR(parseDecimal(produto.preco_custo))
            : item.valor_unitario,
        };
      }),
    );
    fecharDropdownProduto();
  };

  const handleChangeItem = (index, field, value) => {
    setItens((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        if (field === 'produto_busca') {
          return {
            ...item,
            produto_busca: value,
            produto_id: '',
            nome_produto: '',
            referencia: '',
            marca: '',
            categoria: '',
          };
        }

        if (field === 'unidade_medida') {
          return {
            ...item,
            unidade_medida: value,
          };
        }

        if (field === 'quantidade') {
          return {
            ...item,
            quantidade: sanitizeQuantityInput(value),
          };
        }

        if (field === 'valor_unitario') {
          return {
            ...item,
            valor_unitario: formatCurrencyInput(value),
          };
        }

        return {
          ...item,
          [field]: value,
        };
      }),
    );

    if (feedback.text) {
      setFeedback({ type: '', text: '' });
    }
  };

  const handleBlurQuantidade = (index) => {
    setItens((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const parsed = parseDecimalBR(item.quantidade);
        return {
          ...item,
          quantidade: formatQuantity2BR(parsed),
        };
      }),
    );
  };

  const handleBlurValorUnitario = (index) => {
    setItens((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (!item.valor_unitario) return item;
        return {
          ...item,
          valor_unitario: formatCurrencyBR(parseCurrencyBR(item.valor_unitario)),
        };
      }),
    );
  };

  const calcularSubtotal = (item) => {
    const quantidade = parseDecimalBR(item?.quantidade);
    const valorUnitario = parseCurrencyBR(item?.valor_unitario);
    return quantidade * valorUnitario;
  };

  const calcularValorTotal = useCallback(() => {
    return itens.reduce((accumulator, item) => accumulator + calcularSubtotal(item), 0);
  }, [itens]);

  const calcularValorTotalDecimal = useCallback(() => {
    return Number(calcularValorTotal().toFixed(2));
  }, [calcularValorTotal]);

  const fornecedorSelecionado = useMemo(() => {
    return fornecedores.find((fornecedor) => String(fornecedor?.id_pessoa) === String(formEntrada.fornecedor_id));
  }, [fornecedores, formEntrada.fornecedor_id]);

  const totalItensSelecionados = itens.length;

  const quantidadeTotal = useMemo(() => {
    return itens.reduce((accumulator, item) => accumulator + parseDecimalBR(item?.quantidade), 0);
  }, [itens]);

  const shouldShowDataVencimento = formEntrada.forma_pagamento === 'Boleto Bancário' || formEntrada.forma_pagamento === 'A prazo';

  const filtrarProdutos = (term) => {
    const searchTerm = String(term || '').trim().toLowerCase();
    if (!searchTerm) return produtos;

    return produtos.filter((produto) => {
      const nome = String(produto?.nome_produto || '').toLowerCase();
      const referencia = String(produto?.referencia || '').toLowerCase();
      const marca = String(produto?.marca || '').toLowerCase();
      const categoria = String(produto?.categoria || '').toLowerCase();
      return (
        nome.includes(searchTerm)
        || referencia.includes(searchTerm)
        || marca.includes(searchTerm)
        || categoria.includes(searchTerm)
      );
    });
  };

  const produtosFiltradosDropdown = useMemo(() => filtrarProdutos(produtoSearchTerm), [produtos, produtoSearchTerm]);

  const handleOpenFornecedorModal = () => {
    setFornecedorModalOpen(true);
    setFornecedorForm(INITIAL_FORNECEDOR_FORM);
    setFornecedorErro('');
  };

  const handleCloseFornecedorModal = () => {
    if (salvandoFornecedor) return;
    setFornecedorModalOpen(false);
    setFornecedorForm(INITIAL_FORNECEDOR_FORM);
    setFornecedorErro('');
  };

  const handleChangeFornecedor = (event) => {
    const { name, value, type, checked } = event.target;

    if (name === 'tipo_pessoa') {
      setFornecedorForm((previous) => ({
        ...previous,
        tipo_pessoa: value,
        cpf_cnpj: formatCpfCnpj(previous.cpf_cnpj, value),
      }));
      if (fornecedorErro) setFornecedorErro('');
      return;
    }

    let parsedValue = type === 'checkbox' ? checked : value;
    if (name === 'cpf_cnpj') parsedValue = formatCpfCnpj(value, fornecedorForm.tipo_pessoa);
    if (name === 'telefone') parsedValue = formatPhone(value);
    if (name === 'email') parsedValue = String(value || '').replace(/\s/g, '').toLowerCase();

    setFornecedorForm((previous) => ({
      ...previous,
      [name]: parsedValue,
    }));

    if (fornecedorErro) setFornecedorErro('');
  };

  const handleSalvarFornecedorRapido = async (event) => {
    event.preventDefault();

    if (!fornecedorForm.nome_razao_social.trim()) {
      setFornecedorErro('Informe o nome/razão social do fornecedor.');
      return;
    }

    if (!fornecedorForm.tipo_pessoa) {
      setFornecedorErro('Selecione o tipo de pessoa.');
      return;
    }

    if (fornecedorForm.email.trim() && !isValidEmail(fornecedorForm.email.trim())) {
      setFornecedorErro('Informe um e-mail válido.');
      return;
    }

    const payload = {
      nome_razao_social: fornecedorForm.nome_razao_social.trim(),
      nome_fantasia: '',
      tipo_pessoa: tipoPessoaToBackend(fornecedorForm.tipo_pessoa),
      cpf_cnpj: fornecedorForm.cpf_cnpj.trim(),
      rg_ie: '',
      telefone: fornecedorForm.telefone.trim(),
      email: fornecedorForm.email.trim().toLowerCase(),
      whatsapp: '',
      cep: '',
      endereco: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      uf: '',
      observacao: '',
      eh_cliente: false,
      eh_fornecedor: true,
      eh_funcionario: false,
      eh_empresa: false,
      ativo: true,
      permite_fiado: false,
      recebe_notificacoes: true,
    };

    try {
      setSalvandoFornecedor(true);
      const response = await api.post('/pessoas/', payload);
      const fornecedorCriado = response?.data;
      const listaAtualizada = await carregarFornecedores();

      let fornecedorId = fornecedorCriado?.id_pessoa;
      if (!fornecedorId) {
        const match = listaAtualizada.find(
          (fornecedor) =>
            fornecedor?.nome_razao_social === payload.nome_razao_social
            && String(fornecedor?.cpf_cnpj || '') === String(payload.cpf_cnpj || ''),
        );
        fornecedorId = match?.id_pessoa;
      }

      if (fornecedorId) {
        setFormEntrada((previous) => ({
          ...previous,
          fornecedor_id: String(fornecedorId),
        }));
      }

      setFornecedorModalOpen(false);
      setFornecedorForm(INITIAL_FORNECEDOR_FORM);
      setFornecedorErro('');
      setFeedback({ type: 'success', text: 'Fornecedor cadastrado com sucesso.' });
    } catch (error) {
      const status = error?.response?.status;

      if (!status || status === 404 || status === 405) {
        const fornecedorLocalId = `local-${Date.now()}`;
        const fornecedorLocal = {
          id_pessoa: fornecedorLocalId,
          nome_razao_social: payload.nome_razao_social,
          cpf_cnpj: payload.cpf_cnpj,
          eh_fornecedor: true,
        };

        setFornecedores((previous) => [fornecedorLocal, ...previous]);
        setFormEntrada((previous) => ({
          ...previous,
          fornecedor_id: fornecedorLocalId,
        }));

        setFornecedorModalOpen(false);
        setFornecedorForm(INITIAL_FORNECEDOR_FORM);
        setFornecedorErro('');
        setFeedback({
          type: 'success',
          text: 'Fornecedor adicionado localmente. A integração definitiva com backend será aplicada na próxima etapa.',
        });
      } else {
        const apiData = error?.response?.data;
        const firstError =
          typeof apiData === 'object' && apiData ? Object.values(apiData).flat()[0] : 'Não foi possível salvar o fornecedor.';
        setFornecedorErro(String(firstError));
      }
    } finally {
      setSalvandoFornecedor(false);
    }
  };

  const handleSalvarEntrada = async (event) => {
    event.preventDefault();

    if (!String(formEntrada.numero_nota || '').trim()) {
      setFeedback({ type: 'error', text: 'Informe o número da nota.' });
      return;
    }

    if (!formEntrada.data_emissao) {
      setFeedback({ type: 'error', text: 'Informe a data de emissão.' });
      return;
    }

    if (!formEntrada.fornecedor_id) {
      setFeedback({ type: 'error', text: 'Informe o fornecedor.' });
      return;
    }

    if (!itens.length) {
      setFeedback({ type: 'error', text: 'Adicione pelo menos um item.' });
      return;
    }

    const itensInvalidos = itens.some((item) => {
      const quantidade = parseDecimalBR(item?.quantidade);
      const valorUnitario = parseCurrencyBR(item?.valor_unitario);
      return !item?.produto_id || quantidade <= 0 || valorUnitario < 0;
    });

    if (itensInvalidos) {
      setFeedback({ type: 'error', text: 'Informe produto e quantidade dos itens.' });
      return;
    }

    const payload = {
      numero_nota: formEntrada.numero_nota,
      serie: formEntrada.serie,
      data_emissao: formEntrada.data_emissao,
      fornecedor_id: formEntrada.fornecedor_id,
      valor_total: calcularValorTotalDecimal(),
      forma_pagamento: formEntrada.forma_pagamento,
      parcelamento: formEntrada.parcelamento,
      data_vencimento: formEntrada.data_vencimento,
      conferido_fisicamente: formEntrada.conferido_fisicamente,
      etiquetado: formEntrada.etiquetado,
      liberado_venda: formEntrada.liberado_venda,
      observacao_lote: formEntrada.observacao_lote,
      itens: itens.map((item) => ({
        produto_id: Number(item.produto_id),
        nome_produto: item.nome_produto,
        referencia: item.referencia,
        marca: item.marca,
        unidade_medida: item.unidade_medida,
        quantidade: Number(parseDecimalBR(item.quantidade).toFixed(2)),
        valor_unitario: Number(parseCurrencyBR(item.valor_unitario).toFixed(2)),
        subtotal: Number(calcularSubtotal(item).toFixed(2)),
      })),
    };

    // Futuramente:
    // await api.post('/ordens-compra/', payload)
    // Integrar persistencia das tabelas TAB_ORDEM_COMPRA, TAB_OC_ITEM e TAB_ESTOQUE.

    console.info('Payload de entrada preparado:', payload);
    setFeedback({
      type: 'success',
      text: 'Entrada preparada com sucesso. Integração com backend será aplicada na próxima etapa.',
    });
  };

  const handleLimparEntrada = () => {
    setFormEntrada({
      ...INITIAL_FORM,
      data_emissao: getTodayDate(),
    });
    setItens([]);
    setProdutoDropdownAbertoIndex(null);
    setProdutoSearchTerm('');
    setFeedback({ type: '', text: '' });
    carregarProximoNumeroNota();
  };

  const handleCancelarEntrada = () => {
    handleLimparEntrada();
  };

  const totalOperacao = calcularValorTotal();

  return (
    <div className="entrada-page">
      <header className="entrada-header">
        <div>
          <p className="entrada-breadcrumb">COMPRAS / ENTRADA DE MERCADORIA</p>
          <div className="entrada-title-row">
            <h2>Nova Entrada de Mercadoria</h2>
          </div>
        </div>

        <div className="entrada-actions">
          <button type="submit" form="entrada-form" className="btn-product-save">
            <Save size={14} />
            Salvar Entrada
          </button>
          <button type="button" className="btn-product-secondary" onClick={handleLimparEntrada}>
            Limpar
          </button>
          <button type="button" className="btn-product-ghost" onClick={handleCancelarEntrada}>
            Cancelar
          </button>
        </div>
      </header>

      {feedback.text ? (
        <p className={`product-feedback ${feedback.type === 'success' ? 'success' : 'error'}`}>
          {feedback.text}
        </p>
      ) : null}

      <form id="entrada-form" className="entrada-content" onSubmit={handleSalvarEntrada}>
        <div className="entrada-form-column">
          <section className="entrada-section-card">
            <div className="entrada-section-title">
              <FileText size={18} />
              <h3>Dados da Nota Fiscal</h3>
            </div>

            <div className="entrada-note-grid">
              <div className="entrada-field entrada-field-label-right">
                <label htmlFor="numero_nota">N° da nota</label>
                <input
                  id="numero_nota"
                  name="numero_nota"
                  type="text"
                  value={formEntrada.numero_nota}
                  onChange={handleChangeEntrada}
                  placeholder="1"
                  className="entrada-note-number-input"
                />
              </div>

              <div className="entrada-field">
                <label htmlFor="serie">Série</label>
                <input id="serie" name="serie" type="text" value={formEntrada.serie} onChange={handleChangeEntrada} placeholder="001" />
              </div>

              <div className="entrada-field entrada-field-label-center">
                <label htmlFor="data_emissao">Data de emissão</label>
                <input
                  id="data_emissao"
                  name="data_emissao"
                  type="date"
                  value={formEntrada.data_emissao}
                  onChange={handleChangeEntrada}
                  className="entrada-date-input"
                />
              </div>

              <div className="entrada-field">
                <label htmlFor="valor_total">Valor total</label>
                <div className="entrada-money-field">
                  <span className="entrada-money-prefix">R$</span>
                  <input id="valor_total" type="text" value={formatCurrencyBR(totalOperacao)} readOnly className="entrada-money-input" />
                </div>
              </div>
            </div>
          </section>

          <section className="entrada-section-card">
            <div className="entrada-section-head-inline">
              <div className="entrada-section-title">
                <Truck size={18} />
                <h3>Fornecedor</h3>
              </div>

              <button type="button" className="entrada-add-fornecedor-button" onClick={handleOpenFornecedorModal}>
                <Plus size={14} />
                Adicionar fornecedor
              </button>
            </div>

            <div className="entrada-field entrada-field-label-content-start">
              <label htmlFor="fornecedor_id">Fornecedor</label>
              <select id="fornecedor_id" name="fornecedor_id" value={formEntrada.fornecedor_id} onChange={handleChangeEntrada}>
                <option value="">Selecione um fornecedor cadastrado...</option>
                {fornecedores.map((fornecedor) => (
                  <option key={fornecedor?.id_pessoa} value={fornecedor?.id_pessoa}>
                    {fornecedor?.nome_razao_social}
                    {fornecedor?.cpf_cnpj ? ` - ${fornecedor.cpf_cnpj}` : ''}
                  </option>
                ))}
              </select>
              {!fornecedores.length ? <small>Nenhum fornecedor cadastrado.</small> : null}
            </div>
          </section>

          <section className="entrada-section-card entrada-items-card" ref={itensCardRef}>
            <div className="entrada-items-header">
              <div className="entrada-section-title">
                <ShoppingCart size={18} />
                <h3>Itens da Compra</h3>
              </div>

              <div className="entrada-items-actions">
                <span>
                  {totalItensSelecionados} {totalItensSelecionados === 1 ? 'item selecionado' : 'itens selecionados'}
                </span>
                <button type="button" className="entrada-add-item-button" onClick={handleAdicionarItem}>
                  <Plus size={15} />
                  Adicionar item
                </button>
              </div>
            </div>

            <div className="entrada-items-table-wrap entrada-items-table-wrapper">
              <div className="entrada-items-table-header">
                <span>Produto</span>
                <span className="entrada-th-um">U.M</span>
                <span className="entrada-th-right">Quantidade</span>
                <span className="entrada-th-right">Preço Unit.</span>
                <span className="entrada-th-right">Subtotal</span>
                <span className="entrada-th-center">Ação</span>
              </div>

              {!itens.length ? (
                <div className="entrada-empty-row">Nenhum item adicionado.</div>
              ) : (
                <div className="entrada-items-table-body">
                  {itens.map((item, index) => (
                    <div key={item.row_id} className="entrada-items-table-row">
                      <div className="entrada-item-product-cell entrada-item-cell">
                        <div className="entrada-product-combobox">
                          <input
                            ref={(element) => {
                              produtoTriggerRefs.current[index] = element;
                            }}
                            type="text"
                            value={item.produto_busca}
                            readOnly
                            onClick={() => {
                              setProdutoDropdownAbertoIndex(index);
                              setProdutoSearchTerm('');
                              atualizarPosicaoDropdownProduto(index);
                            }}
                            onFocus={() => {
                              setProdutoDropdownAbertoIndex(index);
                              setProdutoSearchTerm('');
                              atualizarPosicaoDropdownProduto(index);
                            }}
                            placeholder="Buscar produto..."
                            className="entrada-product-trigger"
                          />
                        </div>

                        {item.produto_id ? (
                          <div className="entrada-item-product-meta">
                            Ref: {item.referencia || '-'} â€¢ Marca: {item.marca || '-'}
                          </div>
                        ) : null}
                      </div>

                      <div className="entrada-item-cell entrada-item-cell-um">
                        <select value={item.unidade_medida} onChange={(event) => handleChangeItem(index, 'unidade_medida', event.target.value)}>
                          {UNIDADES_MEDIDA.map((unidade) => (
                            <option key={unidade} value={unidade}>
                              {unidade}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="entrada-item-cell">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.quantidade}
                          onChange={(event) => handleChangeItem(index, 'quantidade', event.target.value)}
                          onBlur={() => handleBlurQuantidade(index)}
                          placeholder="0,00"
                          className="entrada-table-input-right entrada-quantity-input"
                        />
                      </div>

                      <div className="entrada-item-cell">
                        <div className="entrada-table-money-field">
                          <span className="entrada-table-money-prefix">R$</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={item.valor_unitario}
                            onChange={(event) => handleChangeItem(index, 'valor_unitario', event.target.value)}
                            onBlur={() => handleBlurValorUnitario(index)}
                            placeholder="0,00"
                            className="entrada-table-money-input"
                          />
                        </div>
                      </div>

                      <div className="entrada-item-subtotal">
                        <strong>{formatCurrencyBRL(calcularSubtotal(item))}</strong>
                      </div>

                      <div className="entrada-item-action">
                        <button
                          type="button"
                          className="entrada-remove-item-button"
                          onClick={() => handleRemoverItem(index)}
                          aria-label="Remover item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {produtoDropdownAbertoIndex !== null ? (
              <div
                ref={produtoDropdownRef}
                className="entrada-product-dropdown-panel"
                style={{
                  top: `${produtoDropdownPosition.top}px`,
                  left: `${produtoDropdownPosition.left}px`,
                  width: `${produtoDropdownPosition.width}px`,
                }}
              >
                <div className="entrada-product-dropdown-search">
                  <input
                    ref={produtoSearchInputRef}
                    type="text"
                    value={produtoSearchTerm}
                    onChange={(event) => setProdutoSearchTerm(event.target.value)}
                    placeholder="Pesquisar por produto, referência, marca ou categoria"
                  />
                </div>

                <div className="entrada-product-dropdown-grid entrada-product-dropdown-grid-head">
                  <span>Produto</span>
                  <span>Referência</span>
                  <span>Marca</span>
                  <span>Categoria</span>
                  <span>U.M</span>
                  <span className="right">Custo</span>
                </div>

                <div className="entrada-product-dropdown-list" role="listbox" aria-label="Lista de produtos">
                  {loadingProdutos ? (
                    <div className="entrada-product-empty">Carregando produtos...</div>
                  ) : !produtos.length ? (
                    <div className="entrada-product-empty">Nenhum produto cadastrado.</div>
                  ) : !produtosFiltradosDropdown.length ? (
                    <div className="entrada-product-empty">Nenhum produto encontrado.</div>
                  ) : (
                    produtosFiltradosDropdown.map((produto) => {
                      const selecionado = Number(itens[produtoDropdownAbertoIndex]?.produto_id) === Number(produto?.id_produto);
                      return (
                        <button
                          key={produto?.id_produto}
                          type="button"
                          className={`entrada-product-grid-row ${selecionado ? 'selected' : ''}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleSelecionarProduto(produtoDropdownAbertoIndex, produto)}
                        >
                          <span title={produto?.nome_produto || '-'}>{produto?.nome_produto || '-'}</span>
                          <span>{produto?.referencia || '-'}</span>
                          <span>{produto?.marca || '-'}</span>
                          <span>{produto?.categoria || '-'}</span>
                          <span>{produto?.unidade_medida || '-'}</span>
                          <span className="right">{formatCurrencyBRL(parseDecimal(produto?.preco_custo))}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}
          </section>

          <section className="entrada-section-card">
            <div className="entrada-section-title">
              <CreditCard size={18} />
              <h3>Pagamento</h3>
            </div>

            <div className="entrada-note-grid">
              <div className="entrada-field">
                <label htmlFor="forma_pagamento">Forma de pagamento</label>
                <select id="forma_pagamento" name="forma_pagamento" value={formEntrada.forma_pagamento} onChange={handleChangeEntrada}>
                  {FORMAS_PAGAMENTO.map((forma) => (
                    <option key={forma} value={forma}>
                      {forma}
                    </option>
                  ))}
                </select>
              </div>

              <div className="entrada-field">
                <label htmlFor="parcelamento">Parcelamento</label>
                <select id="parcelamento" name="parcelamento" value={formEntrada.parcelamento} onChange={handleChangeEntrada}>
                  {PARCELAMENTOS.map((parcelamento) => (
                    <option key={parcelamento} value={parcelamento}>
                      {parcelamento}
                    </option>
                  ))}
                </select>
              </div>

              {shouldShowDataVencimento ? (
                <div className="entrada-field">
                  <label htmlFor="data_vencimento">Data de vencimento</label>
                  <input
                    id="data_vencimento"
                    name="data_vencimento"
                    type="date"
                    value={formEntrada.data_vencimento}
                    onChange={handleChangeEntrada}
                    className="entrada-date-input"
                  />
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="entrada-side-column">
          <article className="entrada-summary-card">
            <div className="entrada-section-title">
              <ClipboardCheck size={18} />
              <h3>Resumo da Operação</h3>
            </div>
            <ul>
              <li>
                <span>Itens selecionados</span>
                <strong>{totalItensSelecionados}</strong>
              </li>
              <li>
                <span>Quantidade total</span>
                <strong>{formatQuantity2BR(quantidadeTotal)}</strong>
              </li>
              <li>
                <span>Base de Cálculo</span>
                <strong>{formatCurrencyBRL(totalOperacao)}</strong>
              </li>
              <li className="entrada-total-highlight">
                <span>Valor total da entrada</span>
                <strong>{formatCurrencyBRL(totalOperacao)}</strong>
              </li>
              <li>
                <span>Fornecedor selecionado</span>
                <strong>{fornecedorSelecionado?.nome_razao_social || 'Não selecionado'}</strong>
              </li>
              <li>
                <span>Data de emissão</span>
                <strong>{formatDateBR(formEntrada.data_emissao)}</strong>
              </li>
            </ul>
          </article>

          <article className="entrada-status-card">
            <div className="entrada-section-title">
              <PackageCheck size={18} />
              <h3>Status do Lote</h3>
            </div>

            <div className="entrada-status-grid">
              <label className="status-check">
                <input
                  type="checkbox"
                  name="conferido_fisicamente"
                  checked={formEntrada.conferido_fisicamente}
                  onChange={handleChangeEntrada}
                />
                <span>Conferido fisicamente</span>
              </label>
              <label className="status-check">
                <input type="checkbox" name="etiquetado" checked={formEntrada.etiquetado} onChange={handleChangeEntrada} />
                <span>Etiquetado</span>
              </label>
              <label className="status-check">
                <input type="checkbox" name="liberado_venda" checked={formEntrada.liberado_venda} onChange={handleChangeEntrada} />
                <span>Liberado para venda</span>
              </label>
            </div>
          </article>

          <article className="entrada-observation-card">
            <div className="entrada-section-title">
              <FileText size={18} />
              <h3>Observações do Lote</h3>
            </div>

            <div className="entrada-field">
              <textarea
                id="observacao_lote"
                name="observacao_lote"
                rows="5"
                placeholder="Adicione detalhes sobre a entrega, avarias ou notas de conferência..."
                value={formEntrada.observacao_lote}
                onChange={handleChangeEntrada}
              />
            </div>
          </article>

          <article className="entrada-decor-card">
            <p>ADEGA DO SIX</p>
            <h4>Lote pronto para conferência e atualização de estoque.</h4>
          </article>
        </aside>
      </form>

      {fornecedorModalOpen ? (
        <div className="entrada-modal-overlay" role="presentation">
          <section className="entrada-modal" role="dialog" aria-modal="true" aria-labelledby="entrada-modal-title">
            <div className="entrada-modal-header">
              <h3 id="entrada-modal-title">Adicionar Fornecedor</h3>
            </div>

            <form className="entrada-modal-form" onSubmit={handleSalvarFornecedorRapido}>
              <div className="entrada-field">
                <label htmlFor="fornecedor_nome_razao_social">Nome/Razão Social</label>
                <input
                  id="fornecedor_nome_razao_social"
                  name="nome_razao_social"
                  type="text"
                  value={fornecedorForm.nome_razao_social}
                  onChange={handleChangeFornecedor}
                  placeholder="Ex: Vinícola Premium LTDA"
                />
              </div>

              <div className="entrada-modal-grid">
                <div className="entrada-field">
                  <label htmlFor="fornecedor_tipo_pessoa">Tipo de pessoa</label>
                  <select id="fornecedor_tipo_pessoa" name="tipo_pessoa" value={fornecedorForm.tipo_pessoa} onChange={handleChangeFornecedor}>
                    <option value="Física">Física</option>
                    <option value="Jurídica">Jurídica</option>
                  </select>
                </div>

                <div className="entrada-field">
                  <label htmlFor="fornecedor_cpf_cnpj">CPF/CNPJ</label>
                  <input
                    id="fornecedor_cpf_cnpj"
                    name="cpf_cnpj"
                    type="text"
                    value={fornecedorForm.cpf_cnpj}
                    onChange={handleChangeFornecedor}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
              </div>

              <div className="entrada-modal-grid">
                <div className="entrada-field">
                  <label htmlFor="fornecedor_telefone">Telefone</label>
                  <input
                    id="fornecedor_telefone"
                    name="telefone"
                    type="text"
                    value={fornecedorForm.telefone}
                    onChange={handleChangeFornecedor}
                    placeholder="(00) 00000-0000"
                  />
                </div>

                <div className="entrada-field">
                  <label htmlFor="fornecedor_email">E-mail</label>
                  <input
                    id="fornecedor_email"
                    name="email"
                    type="email"
                    value={fornecedorForm.email}
                    onChange={handleChangeFornecedor}
                    placeholder="fornecedor@empresa.com"
                  />
                </div>
              </div>

              {fornecedorErro ? <p className="product-feedback error">{fornecedorErro}</p> : null}

              <div className="entrada-modal-actions">
                <button type="submit" className="btn-product-save fornecedor-save-button" disabled={salvandoFornecedor}>
                  <Save size={20} strokeWidth={2.2} />
                  <span>{salvandoFornecedor ? 'Salvando...' : 'Salvar fornecedor'}</span>
                </button>
                <button type="button" className="btn-product-ghost" onClick={handleCloseFornecedorModal}>
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default EntradaMercadoria;


