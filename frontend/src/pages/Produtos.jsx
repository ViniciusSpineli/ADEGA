import { Bell, Search, Upload, UserCircle2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';

const CATEGORIAS = [
  'Vinho Tinto',
  'Vinho Branco',
  'Espumante',
  'Whisky',
  'Vodka',
  'Gin',
  'Cerveja',
  'Energético',
  'Gelo',
  'Petiscos',
  'Outros',
];

const UNIDADES = ['UN', 'CX', 'LT', 'ML', 'KG'];

const INITIAL_FORM = {
  nome: '',
  categoria: 'Vinho Tinto',
  safra: '',
  sku: '',
  historia: '',
  precoCusto: '',
  precoVenda: '',
  estoqueMinimo: '',
  unidade: 'UN',
  ativo: true,
  controlaEstoque: true,
};

const PREVIEW_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBu-QyNr0J5q4mhLCDyaGN6Xo8udZtLVo2IV6s5XIoUCiTSrTmxb92UiHTA5ysK2JMe6qub2qX4BFmqO1rgEU9TwRTvaCm4F26U3hN4_sZgSHaufUMDhfq-xuLV-pr03yLma1rigyPX6gtvU97kK3JHiUuiydqfIS--B8qcJmtUwiS_4OdBNoD85I2XpQ9EhNhdUkuEURc_Bo_r1oCa4w9rXM6dZJU8SkXoA52zNSjqRHCx98ijMDw2DLhtOmX4Y3CFZt1JiqMMEPM';

function formatCurrencyInput(value) {
  const onlyNumbers = String(value || '').replace(/\D/g, '');
  if (!onlyNumbers) return '';

  const numberValue = Number(onlyNumbers) / 100;
  return numberValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatCurrencyFromApi(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseCurrencyBR(value) {
  if (!value) return 0;
  return Number(String(value).replace(/\./g, '').replace(',', '.'));
}

function sanitizeDecimalInput(value) {
  const cleaned = String(value || '').replace(/[^\d.,]/g, '').replace(',', '.');
  const [integerPart, ...decimals] = cleaned.split('.');
  const decimalPart = decimals.join('').slice(0, 3);

  if (decimalPart.length > 0) {
    return `${integerPart}.${decimalPart}`;
  }
  return integerPart;
}

function parseDecimal(value) {
  const normalized = String(value || '0').replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatQuantityBR(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function formatQuantityInputFromApi(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function Produtos() {
  const fileInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const successTimeoutRef = useRef(null);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [estoqueAtualApi, setEstoqueAtualApi] = useState(0);
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(PREVIEW_IMAGE_URL);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [produtos, setProdutos] = useState([]);
  const [produtosLoadError, setProdutosLoadError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState(null);

  const fetchProdutos = useCallback(async () => {
    try {
      setProdutosLoadError(false);
      const response = await api.get('/produtos/');
      const payload = response?.data;
      const lista = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
      setProdutos(lista);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      setProdutos([]);
      setProdutosLoadError(true);
    }
  }, []);

  useEffect(() => {
    fetchProdutos();
  }, [fetchProdutos]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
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
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }

      if (previewImage.startsWith('blob:')) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  useEffect(() => {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }

    if (feedback.type === 'success' && feedback.text) {
      successTimeoutRef.current = setTimeout(() => {
        setFeedback({ type: '', text: '' });
      }, 5000);
    }

    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
        successTimeoutRef.current = null;
      }
    };
  }, [feedback.type, feedback.text]);

  const estoqueAtual = parseDecimal(estoqueAtualApi);
  const estoqueMinimo = parseDecimal(formData.estoqueMinimo);

  const estoqueSituacao = useMemo(() => {
    if (estoqueAtual <= estoqueMinimo) {
      return 'Estoque baixo';
    }
    return 'Estoque adequado';
  }, [estoqueAtual, estoqueMinimo]);

  const produtosFiltrados = useMemo(() => {
    const termo = searchTerm.trim().toLowerCase();
    if (!termo) return produtos;

    return produtos.filter((produto) => {
      const nome = String(produto?.nome_produto || '').toLowerCase();
      const referencia = String(produto?.referencia || '').toLowerCase();
      const marca = String(produto?.marca || '').toLowerCase();

      return nome.includes(termo) || referencia.includes(termo) || marca.includes(termo);
    });
  }, [produtos, searchTerm]);

  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;

    let parsedValue = type === 'checkbox' ? checked : value;

    if (name === 'precoCusto' || name === 'precoVenda') {
      parsedValue = formatCurrencyInput(value);
    }

    if (name === 'estoqueMinimo') {
      parsedValue = sanitizeDecimalInput(value);
    }

    setFormData((previous) => ({
      ...previous,
      [name]: parsedValue,
    }));

    if (feedback.text) {
      setFeedback({ type: '', text: '' });
    }
  };

  const handleSelecionarProduto = (produto) => {
    setProdutoSelecionadoId(produto?.id_produto ?? null);
    setSearchTerm(produto?.nome_produto || '');
    setSearchOpen(false);

    setFormData({
      nome: produto?.nome_produto || '',
      categoria: produto?.categoria || 'Vinho Tinto',
      safra: produto?.referencia || '',
      sku: produto?.marca || '',
      historia: produto?.observacao || '',
      precoCusto: formatCurrencyFromApi(produto?.preco_custo),
      precoVenda: formatCurrencyFromApi(produto?.preco_venda),
      estoqueMinimo: formatQuantityInputFromApi(produto?.estoque_minimo),
      unidade: produto?.unidade_medida || 'UN',
      ativo: Boolean(produto?.ativo),
      controlaEstoque: Boolean(produto?.controla_estoque),
    });

    setEstoqueAtualApi(parseDecimal(produto?.estoque_atual));
    setSelectedImageFile(null);
    setPreviewImage(PREVIEW_IMAGE_URL);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (feedback.text) {
      setFeedback({ type: '', text: '' });
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!formData.nome.trim()) {
      setFeedback({ type: 'error', text: 'Não foi possível salvar o registro: informe o nome do produto.' });
      return;
    }

    const precoCusto = parseCurrencyBR(formData.precoCusto);
    const precoVenda = parseCurrencyBR(formData.precoVenda);

    if (precoVenda < precoCusto) {
      setFeedback({
        type: 'error',
        text: 'Não foi possível salvar o registro: o preço de venda não pode ser menor que o preço de custo.',
      });
      return;
    }

    if (estoqueAtual < 0 || estoqueMinimo < 0) {
      setFeedback({ type: 'error', text: 'Não foi possível salvar o registro: o estoque não pode ser negativo.' });
      return;
    }

    const payload = {
      nome_produto: formData.nome.trim(),
      categoria: formData.categoria,
      referencia: formData.safra?.trim() || '',
      marca: formData.sku?.trim() || '',
      observacao: formData.historia?.trim() || '',
      preco_custo: precoCusto.toFixed(2),
      preco_venda: precoVenda.toFixed(2),
      estoque_minimo: estoqueMinimo.toFixed(3),
      unidade_medida: formData.unidade,
      ativo: formData.ativo,
      controla_estoque: formData.controlaEstoque,
    };

    // Futuramente, se produtoSelecionadoId existir, usar PATCH ou PUT conforme a API final:
    // await api.put(`/produtos/${produtoSelecionadoId}/`, payload)

    try {
      let response;
      if (produtoSelecionadoId) {
        response = await api.put(`/produtos/${produtoSelecionadoId}/`, payload);
      } else {
        response = await api.post('/produtos/', payload);
      }

      const produtoSalvo = response?.data || null;
      setEstoqueAtualApi(parseDecimal(produtoSalvo?.estoque_atual));

      const nomeSalvo = produtoSalvo?.nome_produto || formData.nome.trim();
      setSearchTerm(nomeSalvo);

      if (produtoSalvo?.id_produto) {
        setProdutoSelecionadoId(produtoSalvo.id_produto);
      }

      setFeedback({
        type: 'success',
        text: produtoSelecionadoId ? 'Produto atualizado com sucesso.' : 'Produto salvo com sucesso.',
      });

      await fetchProdutos();
    } catch (error) {
      const apiErrors = error?.response?.data;
      if (apiErrors && typeof apiErrors === 'object') {
        const firstError = Object.values(apiErrors).flat()[0];
        setFeedback({
          type: 'error',
          text: `Não foi possível salvar o registro: ${String(firstError)}`,
        });
      } else {
        setFeedback({ type: 'error', text: 'Não foi possível salvar o registro: erro de comunicação com o servidor.' });
      }
    }
  };

  const handleClear = () => {
    setFormData(INITIAL_FORM);
    setEstoqueAtualApi(0);
    setSelectedImageFile(null);
    setPreviewImage(PREVIEW_IMAGE_URL);
    setProdutoSelecionadoId(null);
    setSearchTerm('');
    setSearchOpen(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setFeedback({ type: '', text: '' });
  };

  const handleCancel = () => {
    setSearchOpen(false);
    setFeedback({ type: '', text: '' });
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const acceptedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!acceptedTypes.includes(file.type)) {
      setFeedback({ type: 'error', text: 'Selecione um arquivo de imagem válido.' });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setSelectedImageFile(file);
    setPreviewImage((previous) => {
      if (String(previous).startsWith('blob:')) {
        URL.revokeObjectURL(previous);
      }
      return URL.createObjectURL(file);
    });

    if (feedback.text) {
      setFeedback({ type: '', text: '' });
    }
  };

  const renderSearchDropdown = () => {
    if (!searchOpen) return null;

    if (produtosLoadError) {
      return <div className="product-search-empty">Não foi possível carregar os produtos.</div>;
    }

    if (!produtos.length) {
      return <div className="product-search-empty">Nenhum produto cadastrado.</div>;
    }

    if (!produtosFiltrados.length) {
      return <div className="product-search-empty">Nenhum produto encontrado.</div>;
    }

    return (
      <div className="product-search-dropdown" role="listbox" aria-label="Lista de produtos">
        {produtosFiltrados.map((produto) => {
          const isSelected = Number(produtoSelecionadoId) === Number(produto?.id_produto);
          return (
            <button
              key={produto?.id_produto}
              type="button"
              className={`product-search-option ${isSelected ? 'selected' : ''}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleSelecionarProduto(produto)}
            >
              <span className="product-search-option-title">{produto?.nome_produto || 'Produto sem nome'}</span>
              <span className="product-search-option-meta">
                Referência: {produto?.referencia || '-'} • Marca: {produto?.marca || '-'}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="products-page">
      <header className="products-header">
        <p className="products-breadcrumb">ESTOQUE / NOVO PRODUTO</p>

        <div className="products-top-actions">
          <div className="product-search-combobox" ref={searchWrapperRef}>
            <div className="products-search product-search-input-wrapper">
              <Search size={16} />
              <input
                type="text"
                placeholder="Buscar produtos..."
                value={searchTerm}
                onFocus={() => setSearchOpen(true)}
                onClick={() => setSearchOpen(true)}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setSearchOpen(true);
                  if (produtoSelecionadoId) {
                    setProdutoSelecionadoId(null);
                  }
                }}
              />
            </div>
            {renderSearchDropdown()}
          </div>

          <button type="button" className="products-icon-btn" aria-label="Notificações">
            <Bell size={17} />
          </button>
          <button type="button" className="products-icon-btn" aria-label="Perfil do usuário">
            <UserCircle2 size={19} />
          </button>
        </div>
      </header>

      <section className="products-title-wrap">
        <h2>Registro de Novo Produto</h2>

        <div className="products-top-form-actions">
          <button type="submit" form="produto-form" className="btn-product-save">
            Salvar Produto
          </button>
          <button type="button" className="btn-product-secondary" onClick={handleClear}>
            Limpar
          </button>
          <button type="button" className="btn-product-ghost" onClick={handleCancel}>
            Cancelar
          </button>
        </div>
      </section>

      {feedback.text ? (
        <p className={`product-feedback ${feedback.type === 'success' ? 'success' : 'error'}`}>
          {feedback.text}
        </p>
      ) : null}

      <form id="produto-form" className="product-form-grid" onSubmit={handleSave}>
        <div className="products-main-column">
          <section className="product-section-card">
            <h3>Informações Básicas</h3>

            <div className="product-field-block">
              <label htmlFor="nome">Nome do produto</label>
              <input
                id="nome"
                name="nome"
                type="text"
                placeholder="Ex: Grand Cru Classé 2018"
                value={formData.nome}
                onChange={handleInputChange}
              />
            </div>

            <div className="product-inline-grid product-inline-grid-3">
              <div className="product-field-block">
                <label htmlFor="categoria">Categoria</label>
                <select id="categoria" name="categoria" value={formData.categoria} onChange={handleInputChange}>
                  {CATEGORIAS.map((categoria) => (
                    <option key={categoria} value={categoria}>
                      {categoria}
                    </option>
                  ))}
                </select>
              </div>

              <div className="product-field-block">
                <label htmlFor="safra">Referencia</label>
                <input
                  id="safra"
                  name="safra"
                  type="text"
                  placeholder="2024"
                  value={formData.safra}
                  onChange={handleInputChange}
                />
              </div>

              <div className="product-field-block">
                <label htmlFor="sku">Marca</label>
                <input
                  id="sku"
                  name="sku"
                  type="text"
                  placeholder="RH-0000"
                  value={formData.sku}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </section>

          <section className="product-section-card">
            <h3>Observação</h3>

            <div className="product-field-block">
              <textarea
                id="historia"
                name="historia"
                rows="4"
                placeholder="Descreva a origem, o terroir e a técnica de maturação..."
                value={formData.historia}
                onChange={handleInputChange}
              />
            </div>
          </section>

          <section className="product-section-card">
            <h3>Valores / Estoque</h3>

            <div className="product-inline-grid product-inline-grid-5">
              <div className="product-field-block">
                <label htmlFor="precoCusto">Preço de custo</label>
                <input
                  id="precoCusto"
                  name="precoCusto"
                  type="text"
                  inputMode="numeric"
                  placeholder="0,00"
                  value={formData.precoCusto}
                  onChange={handleInputChange}
                />
              </div>

              <div className="product-field-block">
                <label htmlFor="precoVenda">Preço de venda</label>
                <input
                  id="precoVenda"
                  name="precoVenda"
                  type="text"
                  inputMode="numeric"
                  placeholder="0,00"
                  value={formData.precoVenda}
                  onChange={handleInputChange}
                />
              </div>

              <div className="product-field-block">
                <label htmlFor="estoqueAtual">Estoque atual</label>
                <input id="estoqueAtual" type="text" value={formatQuantityBR(estoqueAtual)} disabled readOnly />
                <small className="field-help-text">Atualizado automaticamente pelas entradas e vendas.</small>
              </div>

              <div className="product-field-block">
                <label htmlFor="estoqueMinimo">Estoque mínimo</label>
                <input
                  id="estoqueMinimo"
                  name="estoqueMinimo"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={formData.estoqueMinimo}
                  onChange={handleInputChange}
                />
              </div>

              <div className="product-field-block">
                <label htmlFor="unidade">Unidade de medida</label>
                <select id="unidade" name="unidade" value={formData.unidade} onChange={handleInputChange}>
                  {UNIDADES.map((unidade) => (
                    <option key={unidade} value={unidade}>
                      {unidade}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="product-section-card product-status-card">
            <h3>Status do Produto</h3>

            <div className="product-status-grid">
              <label className="status-check">
                <input type="checkbox" name="ativo" checked={formData.ativo} onChange={handleInputChange} />
                <span>Ativo</span>
              </label>

              <label className="status-check">
                <input
                  type="checkbox"
                  name="controlaEstoque"
                  checked={formData.controlaEstoque}
                  onChange={handleInputChange}
                />
                <span>Controla estoque</span>
              </label>
            </div>
          </section>
        </div>

        <aside className="products-side-column">
          <article className="product-preview-card">
            <div className="product-preview-image-wrap">
              <img src={previewImage} alt="Preview do produto" />
              <button type="button" className="btn-upload-image" onClick={handleUploadClick}>
                <Upload size={15} />
                Subir imagem
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden-file-input"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleImageChange}
              />
            </div>
            <div className="product-preview-content">
              <p className="preview-category">{formData.categoria || 'Vinho Tinto'}</p>
              <h4>{formData.nome.trim() || 'Vintage Estate Reserve'}</h4>
              <p className="preview-status">Novo Produto</p>
              {selectedImageFile ? <p className="preview-file-name">{selectedImageFile.name}</p> : null}
            </div>
          </article>

          <article className="product-side-card">
            <h5>Dados Autênticos</h5>
            <p>
              Ao salvar, um registro digital será gerado para este produto, garantindo melhor controle no estoque.
            </p>
          </article>

          <article className="product-side-card">
            <h5>Condições do Estoque</h5>
            <ul>
              <li>
                <span>Estoque atual</span>
                <strong>{formatQuantityBR(estoqueAtual)}</strong>
              </li>
              <li>
                <span>Estoque mínimo</span>
                <strong>{formatQuantityBR(estoqueMinimo)}</strong>
              </li>
              <li>
                <span>Situação</span>
                <strong className={estoqueSituacao === 'Estoque baixo' ? 'stock-low' : 'stock-ok'}>{estoqueSituacao}</strong>
              </li>
            </ul>
          </article>
        </aside>
      </form>
    </div>
  );
}

export default Produtos;
