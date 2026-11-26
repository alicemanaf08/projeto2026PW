import { Link, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import { api } from "../../lib/api.js";
import { dataBr } from "../../lib/formatar.js";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function ListaReservas() {
  const [params] = useSearchParams();
  const cliente = params.get("cliente");
  const busca = useCarregar("reservas", () => api.get("/func/reservas"));
  if (!busca.dados) return <Espera busca={busca} voltar="/app/consultar" />;
  const reservas = cliente ? busca.dados.filter((r) => r.cod_cliente === cliente) : busca.dados;
  return (
    <>
      <h2>{cliente ? `Reservas de ${cliente}` : "Reservas"}</h2>
      {reservas.length === 0 && <p className="centro">Nenhuma reserva ativa.</p>}
      {reservas.map((r) => (
        <Link key={r.id} className="item-lista" to={`/app/reservas/${r.id}`}>
          Quarto {r.quarto} · {dataBr(r.entrada)} a {dataBr(r.saida)}
          <small>
            {r.nome_cliente} ({r.cod_cliente})
          </small>
          {r.invalida && <small className="tag-invalida">RESERVA INVÁLIDA: quarto interditado</small>}
        </Link>
      ))}
      <Botao to={cliente ? `/app/reservas/nova?cliente=${cliente}` : "/app/reservas/nova"} cor="amarelo">
        Fazer reserva
      </Botao>
    </>
  );
}
