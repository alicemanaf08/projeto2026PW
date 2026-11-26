import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { ConcordarTermos, DadosReserva, Espera } from "../comum.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function ApagarReserva() {
  const { id } = useParams();
  const ir = useNavigate();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const hotel = useCarregar("/hotel/info");
  const { enviando, erro, enviar } = useEnvio();
  const [concordo, setConcordo] = useState(false);
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" tom="oliva" />;
  const telefone = hotel.dados?.telefone_financeiro;

  const apagar = () =>
    enviar(async () => {
      await api.del(`/cliente/reservas/${id}`);
      ir("/reservas", { replace: true, state: { aviso: `Reserva do quarto ${r.quarto} apagada.` } });
    });

  return (
    <Cartao voltar={`/reservas/${id}`} tom="oliva">
      <h2>Quarto {r.quarto}</h2>
      <DadosReserva reserva={r} comStatus />
      <p className="centro">
        <strong>ATENÇÃO! Ao apagar essa reserva é necessário que o cliente esteja de acordo com os:</strong>
      </p>
      <ConcordarTermos marcado={concordo} aoMudar={setConcordo} telefone={telefone} />
      <p className="centro">
        Casos de reembolso são realizados pelo <strong>financeiro</strong> do hotel!
        {telefone && (
          <>
            {" "}
            Contato: <strong>{telefone}</strong>
          </>
        )}
      </p>
      <Mensagem>{erro?.message}</Mensagem>
      <div className="acoes">
        <Botao cor="perigo" onClick={apagar} disabled={!concordo || enviando}>
          Apagar reserva
        </Botao>
      </div>
    </Cartao>
  );
}
