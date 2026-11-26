import { Navigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { AvisoPagamento, DadosReserva, Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function ReservaMarcada() {
  const { id } = useParams();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const hotel = useCarregar("/hotel/info");
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" />;
  if (r.status !== "pendente") return <Navigate to={`/reservas/${id}`} replace />;
  return (
    <Cartao voltar="/reservas" titulo="Reserva marcada com sucesso!">
      <AvisoPagamento reserva={r} telefone={hotel.dados?.telefone_financeiro} />
      <h3 className="numero-quarto">Quarto: {r.quarto}</h3>
      <DadosReserva reserva={r} comCliente />
      <div className="acoes">
        <Botao to={`/reservas/${id}/pagar`} cor="verde-escuro">
          Efetuar pagamento via PIX
        </Botao>
        <Botao to={`/reservas/${id}/pagar`} cor="oliva">
          Visualizar reserva
        </Botao>
      </div>
    </Cartao>
  );
}
