import { Link } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { dataBr, statusPagamento } from "../../lib/formatar.js";
import { Aviso, Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function MinhasReservas() {
  const busca = useCarregar("/cliente/reservas");
  if (!busca.dados) return <Espera busca={busca} voltar="/inicio" tom="oliva" />;
  const reservas = busca.dados;
  return (
    <Cartao voltar="/inicio" tom="oliva" estreito>
      <Aviso />
      {reservas.length === 0 ? (
        <>
          <h2 className="vazio">Você ainda não tem reservas!</h2>
          <div className="acoes">
            <Botao to="/andares" cor="oliva" grande>
              Fazer reserva
            </Botao>
          </div>
        </>
      ) : (
        <>
          <h2 className="instrucao">Clique em uma reserva para ver mais detalhes</h2>
          <ul className="lista-reservas">
            {reservas.map((r) => (
              <li key={r.id}>
                <Link to={`/reservas/${r.id}`} className={r.invalida ? "reserva-invalida" : undefined}>
                  <span>Quarto {r.quarto}</span>
                  <span>
                    {dataBr(r.entrada)} - {dataBr(r.saida)}
                  </span>
                  {r.invalida ? <span>RESERVA INVÁLIDA: quarto interditado</span> : <span>Status: {statusPagamento(r.status)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Cartao>
  );
}
