import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { dataBr, moeda } from "../../lib/formatar.js";
import { Aviso, DadosReserva, Espera, ROTULO_STATUS_QUARTO } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

const camas = (n, tipo) => n > 0 && `${n} cama${n > 1 ? "s" : ""} de ${tipo}`;
const comodidades = (q) =>
  [camas(q.camas_casal, "casal"), camas(q.camas_solteiro, "solteiro"), q.ar ? "ar-condicionado" : "", q.banheira ? "banheira" : ""]
    .filter(Boolean)
    .join(" · ");

export default function QuartoFunc() {
  const { numero } = useParams();
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [confirmando, setConfirmando] = useState(false);
  const busca = useCarregar(`quarto|${numero}`, () => api.get(`/func/quartos/${encodeURIComponent(numero)}`));
  if (!busca.dados) return <Espera busca={busca} voltar="/app/consultar/quarto" />;

  const { quarto: q, reserva, futuras } = busca.dados;
  const excluir = () =>
    enviar(async () => {
      await chamar(`/func/quartos/${q.numero}`, { metodo: "DELETE" }, { gerente: true });
      ir(`/app/andares/${q.andar}`, { replace: true, state: { aviso: `Quarto ${q.numero} excluído.` } });
    });

  return (
    <>
      <Aviso />
      <div className="dados">
        <h3>Quarto {q.numero}</h3>
        <p className="descricao">{q.descricao}</p>
        {comodidades(q) && <p>{comodidades(q)}</p>}
        <p>
          <span className="rot">Diária:</span> {moeda(q.valor_diaria)}
        </p>
        {q.status === "reservado" && (
          <p>
            <span className={`status status-${q.status}`}>{ROTULO_STATUS_QUARTO[q.status]}</span>
          </p>
        )}
      </div>

      {q.status === "livre" && (
        <>
          <h2 className="sucesso-func">Quarto livre</h2>
          <Botao to={`/app/reservas/nova?quarto=${q.numero}`} cor="amarelo">
            Fazer reserva
          </Botao>
        </>
      )}
      {q.status === "interditado" && <h2 className="nenhum">Quarto interditado</h2>}
      {reserva && (
        <>
          <DadosReserva reserva={reserva} />
          <div className="par-func">
            <Botao to={`/app/reservas/${reserva.id}?modo=editar`}>Editar reserva</Botao>
            <Botao to={`/app/reservas/${reserva.id}?modo=apagar`} cor="perigo">
              Apagar reserva
            </Botao>
          </div>
        </>
      )}
      {futuras.length > 0 && (
        <>
          <h3 className="sub-func">Próximas reservas</h3>
          {futuras.map((r) => (
            <Link key={r.id} className="item-lista" to={`/app/reservas/${r.id}`}>
              {dataBr(r.entrada)} a {dataBr(r.saida)}
              <small>
                {r.nome_cliente} ({r.cod_cliente})
              </small>
            </Link>
          ))}
        </>
      )}

      <Mensagem>{erro?.message}</Mensagem>
      <Botao to={`/app/quartos/${q.numero}/editar`} cor="contorno">
        Editar quarto
      </Botao>
      {confirmando ? (
        <div className="pergunta-func">
          <p>Excluir o quarto {q.numero}? (código de gerente)</p>
          <div className="par-func">
            <Botao cor="perigo" onClick={() => setConfirmando(false)}>
              Cancelar
            </Botao>
            <Botao cor="vermelho" onClick={excluir} disabled={enviando}>
              Excluir quarto
            </Botao>
          </div>
        </div>
      ) : (
        <Botao cor="perigo" onClick={() => setConfirmando(true)}>
          Excluir quarto
        </Botao>
      )}
    </>
  );
}
