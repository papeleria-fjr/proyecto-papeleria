interface Props { contexto: string }

export function Header({ contexto }: Props) {
  return <header className="header"><strong>PAPELERÍA ESCOLAR</strong><span>
    {contexto}</span></header>
}
