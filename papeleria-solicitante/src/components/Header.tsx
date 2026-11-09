import logoizquierdo from '../assets/logotipo_nuevo-1.png'; // FELIX EDUCACIÓN BILINGUE Y CATÓLICA

interface Props { contexto: string } 

export function Header({ contexto }: Props) {
  return (
    <header className="header">
      <div className="header-brand">
        <img src={logoizquierdo} alt="Logo Félix Educación Bilingüe y Católica" className="header-logo" />
        <strong>PAPELERIA - COLEGIO FÉLIX DE JESÚS ROUGIER</strong>
      </div>
      <span className="header-context">{contexto}</span>
    </header>
  );
}
