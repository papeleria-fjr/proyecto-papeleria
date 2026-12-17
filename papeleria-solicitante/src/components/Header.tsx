import logoizquierdo from '../assets/logotipo_nuevo-1.png'; // FELIX EDUCACIÓN BILINGUE Y CATÓLICA

export function Header() {
  return (
    <header className="header">
      <div className="header-brand">
        <img src={logoizquierdo} alt="Logo Félix Educación Bilingüe y Católica" className="header-logo" />
        <strong>PAPELERÍA - COLEGIO FÉLIX DE JESÚS ROUGIER</strong>
      </div>
    </header>
  );
}
