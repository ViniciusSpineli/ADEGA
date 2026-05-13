import Produtos from '../pages/Produtos';

function MainContent({ activeKey, activeSection }) {
  if (!activeSection) {
    return (
      <section className="main-content-card">
        <h2>Bem-vindo ao sistema</h2>
        <p>Selecione uma opção no menu lateral para começar.</p>
      </section>
    );
  }

  if (activeKey === 'produtos') {
    return <Produtos />;
  }

  return (
    <section className="main-content-card">
      <h2>{activeSection.title}</h2>
      <p>{activeSection.description}</p>
    </section>
  );
}

export default MainContent;
