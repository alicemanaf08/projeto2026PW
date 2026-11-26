import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { dataBr, moeda } from "../../lib/formatar.js";
import { CabecalhoQuarto, Espera, FormDatas } from "../comum.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function EditarReserva() {
  const { id } = useParams();
  const busca = useCarregar(`/cliente/reservas/${id}`);
  const r = busca.dados;
  if (!r) return <Espera busca={busca} voltar="/reservas" tom="oliva" />;
  if (r.status !== "pendente") return <Navigate to={`/reservas/${id}`} replace />;
  return <Edicao reserva={r} />;
}

function Edicao({ reserva: r }) {
  const [params] = useSearchParams();
  const entrada = params.get("entrada");
  const saida = params.get("saida");
  const consultando = entrada !== null && saida !== null;
  const { key } = useLocation();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const quarto = useCarregar(`/quartos/${r.quarto}`);
  const consulta = useCarregar(`edicao|${r.id}|${entrada}|${saida}|${key}`, () =>
    consultando
      ? api.post(`/cliente/reservas/${r.id}/disponibilidade`, { entrada, saida })
      : Promise.resolve(null),
  );
  const voltar = `/reservas/${r.id}`;
  if (!quarto.dados) return <Espera busca={quarto} voltar={voltar} tom="oliva" />;
  if (consulta.carregando) return <Espera busca={consulta} />;

  const livre = consulta.dados?.livre === true;

  const finalizar = () =>
    enviar(async () => {
      try {
        await api.put(`/cliente/reservas/${r.id}`, { entrada, saida });
        ir(voltar, { replace: true, state: { aviso: "Reserva alterada." } });
      } catch (e) {
        if (e.status === 409) consulta.recarregar();
        throw e;
      }
    });

  return (
    <Cartao voltar={voltar} tom="oliva">
      <CabecalhoQuarto quarto={quarto.dados} />
      <Mensagem>{erro?.message}</Mensagem>
      {livre ? (
        <>
          <h3 className="situacao">Quarto livre</h3>
          <div className="dados-reserva">
            <p>Data de entrada: {dataBr(entrada)}</p>
            <p>Data de saída: {dataBr(saida)}</p>
            <p>Valor: {moeda(consulta.dados.valor)}</p>
            <p>Código do cliente: {r.cod_cliente}</p>
          </div>
          <div className="acoes">
            <Botao cor="oliva" onClick={finalizar} disabled={enviando}>
              Finalizar edição de reserva
            </Botao>
            <Botao cor="contorno-oliva" to={voltar}>
              Cancelar
            </Botao>
          </div>
        </>
      ) : (
        <>
          <Mensagem>{consulta.erro?.message}</Mensagem>
          {consulta.dados && (
            <>
              <h3 className="situacao">Quarto ocupado na data inserida</h3>
              <p className="centro">
                <strong>Insira outra data para consultar a disponibilidade</strong>
              </p>
            </>
          )}
          <FormDatas
            key={key}
            inicial={consultando ? undefined : r}
            cor="oliva"
            textoBotao={consultando ? "Consultar data" : "Consultar para edição"}
            cancelar={voltar}
            aoConsultar={(e, s) => ir(`?${new URLSearchParams({ entrada: e, saida: s })}`, { replace: true })}
          />
        </>
      )}
    </Cartao>
  );
}
