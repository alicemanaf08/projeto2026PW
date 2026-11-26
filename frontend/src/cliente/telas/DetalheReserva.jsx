import { useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { Aviso, CabecalhoQuarto, DadosReserva, Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function DetalheReserva() {
  const { id } = useParams();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" tom="oliva" />;
  return <Detalhe reserva={r} />;
}

function Detalhe({ reserva: r }) {
  const quarto = useCarregar(`/quartos/${r.quarto}`);
  const hotel = useCarregar("/hotel/info");
  const invalida = Boolean(r.invalida);
  const pendente = r.status === "pendente" && !invalida;
  const contato = hotel.dados ? `: ${hotel.dados.telefone}` : ".";
  return (
    <Cartao voltar="/reservas" tom="oliva">
      <Aviso />
      {quarto.dados ? <CabecalhoQuarto quarto={quarto.dados} /> : <h2>Quarto {r.quarto}</h2>}
      {invalida && (
        <div className="aviso-invalida" role="alert">
          <strong>RESERVA INVÁLIDA</strong>
          <p>O quarto {r.quarto} está interditado. Entre em contato com o hotel para resolver{contato}</p>
        </div>
      )}
      <DadosReserva reserva={r} comStatus />
      {!invalida && r.status === "paga" && <p className="nota">Reserva paga: para alterar as datas, fale com o hotel{contato}</p>}
      {!invalida && r.status === "confirmada" && (
        <p className="nota">Reserva feita no hotel, com pagamento no caixa. Para alterar as datas, fale com o hotel{contato}</p>
      )}
      <div className="acoes">
        {pendente && (
          <>
            <Botao to={`/reservas/${r.id}/pagar`} cor="verde-escuro">
              Efetuar pagamento via PIX
            </Botao>
            <Botao to={`/reservas/${r.id}/editar`} cor="oliva">
              Editar reserva
            </Botao>
          </>
        )}
        <Botao to={`/reservas/${r.id}/apagar`} cor="perigo">
          Apagar reserva
        </Botao>
      </div>
    </Cartao>
  );
}
