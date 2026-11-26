import Botao from "../../componentes/Botao.jsx";

export default function BotoesQuartos({ quartos }) {
  return (
    <div className="grade-botoes">
      {quartos.map((q) => (
        <Botao key={q.numero} to={`/quartos/${q.numero}`} grande>
          {q.numero}
          {q.status === "interditado" && <small>interditado</small>}
        </Botao>
      ))}
    </div>
  );
}
