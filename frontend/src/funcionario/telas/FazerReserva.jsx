import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { dataBr, hojeIso, moeda } from "../../lib/formatar.js";
import { diaSeguinte } from "../../cliente/regras.js";
import { DadosReserva, Sucesso } from "../comum.jsx";
import { api } from "../../lib/api.js";
import { useEnvio } from "../ganchos.js";

export default function FazerReserva() {
  const [params] = useSearchParams();
  const { enviando, erro, enviar } = useEnvio();
  const [f, setF] = useState({ cod_func: "", cod_cliente: params.get("cliente") ?? "", quarto: params.get("quarto") ?? "", entrada: "", saida: "" });
  const [etapa, setEtapa] = useState("form");
  const [valor, setValor] = useState(0);
  const [reserva, setReserva] = useState(null);
  const mudar = (k, v) => setF((a) => ({ ...a, [k]: v }));
  const corpo = () => ({ entrada: f.entrada, saida: f.saida, cod_cliente: f.cod_cliente.trim().toUpperCase(), quarto: f.quarto.trim().toUpperCase() });
  const codFunc = () => f.cod_func.trim().toUpperCase();
  const hoje = hojeIso();

  const consultar = (e) => {
    e.preventDefault();
    enviar(async () => {
      const r = await api.post("/func/reservas/verificar", corpo(), { codigo: codFunc() });
      setValor(r.valor);
      setEtapa(r.livre ? "confirmar" : "ocupado");
    });
  };
  const confirmar = () =>
    enviar(async () => {
      try {
        const r = await api.post("/func/reservas", corpo(), { codigo: codFunc() });
        setReserva(r.reserva);
        setEtapa("feito");
      } catch (e) {
        if (e.status === 409) setEtapa("ocupado");
        throw e;
      }
    });

  if (etapa === "feito") {
    return (
      <>
        <Sucesso>Reserva realizada com sucesso!</Sucesso>
        <p className="centro">Pagamento no caixa.</p>
        <DadosReserva reserva={reserva} />
        <Botao to={`/app/reservas/${reserva.id}`} cor="amarelo">
          Ver reserva
        </Botao>
        <Botao to="/app" cor="contorno">
          Voltar ao início
        </Botao>
      </>
    );
  }
  if (etapa === "ocupado") {
    return (
      <>
        <h2 className="nenhum">Quarto reservado nessa data</h2>
        <p className="centro">
          Quarto {corpo().quarto}, de {dataBr(f.entrada)} a {dataBr(f.saida)}. Ele também pode estar interditado.
        </p>
        <Mensagem>{erro?.message}</Mensagem>
        <Botao onClick={() => setEtapa("form")}>Voltar</Botao>
      </>
    );
  }
  if (etapa === "confirmar") {
    return (
      <>
        <h2>Confirmar reserva</h2>
        <div className="dados">
          <p>
            <span className="rot">Cliente:</span> {corpo().cod_cliente}
          </p>
          <p>
            <span className="rot">Quarto:</span> {corpo().quarto}
          </p>
          <p>
            <span className="rot">Entrada:</span> {dataBr(f.entrada)}
          </p>
          <p>
            <span className="rot">Saída:</span> {dataBr(f.saida)}
          </p>
          <p>
            <span className="rot">Valor:</span> {moeda(valor)}
          </p>
        </div>
        <Mensagem>{erro?.message}</Mensagem>
        <Botao onClick={confirmar} disabled={enviando}>
          Confirmar
        </Botao>
        <Botao cor="contorno" onClick={() => setEtapa("form")} disabled={enviando}>
          Voltar
        </Botao>
      </>
    );
  }
  return (
    <form noValidate onSubmit={consultar} className="form-func">
      <h2>Fazer reserva</h2>
      <Campo name="codigo_quem_reserva" rotulo="Código do funcionário" placeholder="Digite o seu código" autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} data-lpignore="true" data-1p-ignore="true" value={f.cod_func} onChange={(e) => mudar("cod_func", e.target.value)} />
      <Campo name="cod_cliente" rotulo="Código do cliente" placeholder="CLXXXXX" value={f.cod_cliente} onChange={(e) => mudar("cod_cliente", e.target.value)} />
      <Campo name="quarto" rotulo="Quarto (EX: A1)" maxLength={4} value={f.quarto} onChange={(e) => mudar("quarto", e.target.value)} />
      <div className="par-func">
        <Campo name="entrada" rotulo="Data de entrada" type="date" min={hoje} value={f.entrada} onChange={(e) => mudar("entrada", e.target.value)} />
        <Campo name="saida" rotulo="Data de saída" type="date" min={diaSeguinte(f.entrada || hoje)} value={f.saida} onChange={(e) => mudar("saida", e.target.value)} />
      </div>
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Consultar
        </Botao>
        <Botao to="/app" cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
