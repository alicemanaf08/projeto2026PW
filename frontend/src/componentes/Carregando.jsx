export default function Carregando({ texto = "Carregando..." }) {
  return (
    <div className="carregando" role="status">
      {texto}
    </div>
  );
}
