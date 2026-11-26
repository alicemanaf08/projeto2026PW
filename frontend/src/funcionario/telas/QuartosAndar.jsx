import { Link, useParams } from "react-router-dom";
import { api } from "../../lib/api.js";
import { Aviso, Espera, ROTULO_STATUS_QUARTO } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function QuartosAndar() {
  const { letra } = useParams();
  const busca = useCarregar(`andar|${letra}`, () => api.get(`/andares/${encodeURIComponent(letra)}/quartos`));
  if (!busca.dados) return <Espera busca={busca} voltar="/app/andares" />;
  return (
    <>
      <h2>Andar {letra.toUpperCase()}</h2>
      <Aviso />
      {busca.dados.length === 0 && <p className="centro">Este andar não tem quartos.</p>}
      {busca.dados.map((q) => (
        <Link key={q.numero} className="item-lista" to={`/app/quartos/${q.numero}`}>
          {q.numero} · <span className={`status status-${q.status}`}>{ROTULO_STATUS_QUARTO[q.status] ?? q.status}</span>
          <small>{q.descricao}</small>
        </Link>
      ))}
    </>
  );
}
