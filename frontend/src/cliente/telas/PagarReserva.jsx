import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { AvisoPagamento, ConcordarTermos, DadosReserva, Espera } from "../comum.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function PagarReserva() {
  const { id } = useParams();
  const ir = useNavigate();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const hotel = useCarregar("/hotel/info");
  const { enviando, erro, enviar } = useEnvio();
  const [concordo, setConcordo] = useState(false);
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" />;
  if (r.status !== "pendente") return <Navigate to={`/reservas/${id}`} replace />;
  const telefone = hotel.dados?.telefone_financeiro;

  const pagar = () =>
    enviar(async () => {
      await api.post(`/cliente/reservas/${id}/pagar`, { concordou_termos: concordo, forma: "pix" });
      ir(`/reservas/${id}/paga`, { replace: true });
    });

  return (
    <Cartao voltar={`/reservas/${id}`} titulo="Reserva marcada com sucesso!">
      <h3 className="numero-quarto">Quarto: {r.quarto}</h3>
      <DadosReserva reserva={r} comCliente />
      <div className="acoes">
        <Botao to={`/reservas/${id}/editar`} cor="oliva">
          Editar reserva
        </Botao>
      </div>
      <AvisoPagamento reserva={r} telefone={telefone} />
      <p className="centro">
        <strong>Para realizar o pagamento online via PIX concorde com os termos:</strong>
      </p>
      <ConcordarTermos marcado={concordo} aoMudar={setConcordo} telefone={telefone} />
      <Mensagem>{erro?.message}</Mensagem>
      {concordo && (
        <div className="acoes">
          <Botao cor="verde-escuro" onClick={pagar} disabled={enviando}>
            Efetuar pagamento via PIX
          </Botao>
        </div>
      )}
    </Cartao>
  );
}
