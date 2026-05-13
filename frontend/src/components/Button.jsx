function Button({ children, type = 'button', variant = 'primary', onClick, fullWidth = false }) {
  const classes = `btn btn-${variant} ${fullWidth ? 'btn-full' : ''}`.trim();

  return (
    <button type={type} className={classes} onClick={onClick}>
      {children}
    </button>
  );
}

export default Button;
