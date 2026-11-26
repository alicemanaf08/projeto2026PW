import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { dataBr, moeda } from "../../lib/formatar.js";
import { CabecalhoQuarto, Espera, FormDatas } from "../comum.jsx";
import { useCliente } from "../ContextoCliente.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function Disponibilidade() {
  const { numero } = useParams();
  const [params] = useSearchParams();
  const entrada = params.get("entrada");
  const saida = params.get("saida");
  const { key } = useLocation();
  const ir = useNavigate();
  const { cliente } = useCliente();
  const { enviando, erro, enviar } = useEnvio();

  const caminho = `/quartos/${encodeURIComponent(numero)}`;
  const quarto = useCarregar(caminho);
  const consulta = useCarregar(`${caminho}|${entrada}|${saida}|${key}`, () =>
    api.post(`${caminho}/disponibilidade`, { entrada, saida }),
  );

  if (entrada === null || saida === null) return <Navigate to={`/quartos/${numero}`} replace />;
  if (!quarto.dados) return <Espera busca={quarto} voltar="/andares" />;
  if (consulta.carregando) return <Espera busca={consulta} />;

  const q = quarto.dados;
  const livre = consulta.dados?.livre === true;

  const reservar = () =>
    enviar(async () => {
      try {
        const r = await api.post("/cliente/reservas", { quarto: q.numero, entrada, saida });
        ir(`/reservas/${r.reserva.id}/marcada`, { replace: true });
      } catch (e) {
        if (e.status === 409) consulta.recarregar();
        throw e;
      }
    });

  return (
    <Cartao voltar={`/quartos/${q.numero}`}>
      <CabecalhoQuarto quarto={q} />
      <Mensagem>{erro?.message}</Mensagem>
      {livre ? (
        <>
          <h3 className="situacao">Quarto livre</h3>
          <div className="dados-reserva">
            <p>Data de entrada: {dataBr(entrada)}</p>
            <p>Data de saída: {dataBr(saida)}</p>
            <p>Valor: {moeda(consulta.dados.valor)}</p>
          </div>
          <Campo className="codigo-cliente" name="cod_cliente" rotulo="Código do cliente" value={cliente.codigo} readOnly />
          <div className="acoes">
            <Botao onClick={reservar} disabled={enviando}>
              Fazer reserva
            </Botao>
          </div>
        </>
      ) : (
        <>
          {consulta.erro ? (
            <Mensagem>{consulta.erro.message}</Mensagem>
          ) : (
            <>
              <h3 className="situacao">Quarto ocupado na data inserida</h3>
              <p className="centro">
                <strong>Insira outra data para consultar a disponibilidade</strong>
              </p>
            </>
          )}
          <FormDatas
            key={key}
            textoBotao="Consultar data para reserva"
            aoConsultar={(e, s) => ir(`?${new URLSearchParams({ entrada: e, saida: s })}`, { replace: true })}
          />
        </>
      )}
    </Cartao>
  );
}
