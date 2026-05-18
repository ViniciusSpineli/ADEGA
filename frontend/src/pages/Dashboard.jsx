import { BarChart3, Boxes, Package, ShoppingCart, Truck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainContent from '../components/MainContent';
import Sidebar from '../components/Sidebar';

const menuItems = [
  { key: 'produtos', title: 'Produtos', icon: Package },
  { key: 'pessoas', title: 'Pessoas', icon: Users },
  { key: 'entrada', title: 'Entrada de Mercadoria', icon: Truck },
  { key: 'vendas', title: 'Vendas', icon: ShoppingCart },
  { key: 'estoque', title: 'Estoque', icon: Boxes },
  { key: 'relatorios', title: 'Relatórios', icon: BarChart3 },
];

const contentMap = {
  produtos: {
    title: 'Produtos',
    description: 'Área de cadastro e consulta de produtos.',
  },
  pessoas: {
    title: 'Pessoas',
    description: 'Área de cadastro de clientes, fornecedores e empresa.',
  },
  entrada: {
    title: 'Entrada de Mercadoria',
    description: 'Área para registrar compras e entrada de produtos no estoque.',
  },
  vendas: {
    title: 'Vendas',
    description: 'Área para registrar pedidos de venda.',
  },
  estoque: {
    title: 'Estoque',
    description: 'Área para consulta e controle de estoque.',
  },
  relatorios: {
    title: 'Relatórios',
    description: 'Área para visualização de relatórios do sistema.',
  },
};

function Dashboard() {
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState(null);

  const activeSection = useMemo(() => {
    if (!activeMenu) {
      return null;
    }
    return contentMap[activeMenu];
  }, [activeMenu]);

  const handleLogout = () => {
    localStorage.removeItem('usuarioLogado');
    navigate('/login');
  };

  return (
    <main className="dashboard-page">
      <div className="dashboard-shell">
        <Sidebar
          menuItems={menuItems}
          activeItem={activeMenu}
          onSelect={setActiveMenu}
          onLogout={handleLogout}
        />

        <section className="dashboard-main">
          {activeMenu !== 'produtos' && activeMenu !== 'pessoas' && activeMenu !== 'entrada' ? (
            <header className="dashboard-main-header">
              <h1>Painel da Adega</h1>
              <p>Gestão inteligente para produtos, pessoas, estoque e vendas.</p>
            </header>
          ) : null}

          <MainContent activeKey={activeMenu} activeSection={activeSection} />
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
