function Sidebar({ menuItems, activeItem, onSelect, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand-wrap">
        <p className="sidebar-brand">ADEGA DO SIX</p>
        <div className="sidebar-brand-line" />
      </div>

      <nav className="sidebar-menu" aria-label="Menu principal">
        {menuItems.map(({ key, title, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`sidebar-item ${activeItem === key ? 'active' : ''}`}
            onClick={() => onSelect(key)}
          >
            <Icon size={18} />
            <span>{title}</span>
          </button>
        ))}
      </nav>

      <button type="button" className="sidebar-logout" onClick={onLogout}>
        Sair
      </button>
    </aside>
  );
}

export default Sidebar;
