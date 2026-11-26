import { Navigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function PagamentoRealizado() {
  const { id } = useParams();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" />;
  if (r.status !== "paga") return <Navigate to={`/reservas/${id}`} replace />;
  return (
    <Cartao voltar="/reservas" titulo="Pagamento de entrada realizado com sucesso!" estreito>
      <div className="acoes folga">
        <Botao to={`/reservas/${id}`} cor="oliva" grande>
          Visualizar reserva
        </Botao>
      </div>
    </Cartao>
  );
}
