import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { diaSeguinte } from "../../cliente/regras.js";
import { hojeIso, moeda } from "../../lib/formatar.js";
import { Aviso, DadosReserva, Espera, ROTULO_STATUS_RESERVA } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function ReservaFunc() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const modo = params.get("modo");
  const [apagada, setApagada] = useState(false);
  const busca = useCarregar(`reserva|${id}`, () => api.get(`/func/reservas/${encodeURIComponent(id)}`));

  if (apagada) {
    return (
      <>
        <h2 className="excluido">Reserva apagada com sucesso!</h2>
        <Botao to="/app">Voltar ao início</Botao>
      </>
    );
  }
  if (!busca.dados) return <Espera busca={busca} voltar="/app/reservas" />;
  const r = busca.dados;
  if (modo === "editar") return <Editar reserva={r} aoSalvar={busca.recarregar} />;
  if (modo === "apagar") return <Apagar reserva={r} aoApagar={() => setApagada(true)} />;
  return (
    <>
      <Aviso />
      <DadosReserva reserva={r} />
      <Botao to={`/app/reservas/${r.id}?modo=editar`}>Editar reserva</Botao>
      <Botao to={`/app/reservas/${r.id}?modo=apagar`} cor="perigo">
        Apagar reserva
      </Botao>
    </>
  );
}

function Editar({ reserva, aoSalvar }) {
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [entrada, setEntrada] = useState(reserva.entrada);
  const [saida, setSaida] = useState(reserva.saida);
  const [status, setStatus] = useState(reserva.status);
  const voltar = `/app/reservas/${reserva.id}`;
  const hoje = hojeIso();
  const emAndamento = reserva.entrada < hoje && reserva.saida >= hoje;
  const saidaMinima = [diaSeguinte(entrada || hoje), hoje].sort().at(-1);

  const concluir = (e) => {
    e.preventDefault();
    enviar(async () => {
      const r = await chamar(`/func/reservas/${reserva.id}`, { metodo: "PUT", corpo: { entrada, saida, status } });
      aoSalvar();
      ir(voltar, { replace: true, state: { aviso: `Reserva alterada. Novo valor: ${moeda(r.valor)}` } });
    });
  };
  return (
    <form noValidate onSubmit={concluir} className="form-func">
      <h2>Editar reserva do quarto {reserva.quarto}</h2>
      <div className="par-func">
        <Campo name="entrada" rotulo="Nova data de entrada" type="date" min={emAndamento ? reserva.entrada : hoje} value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        <Campo name="saida" rotulo="Nova data de saída" type="date" min={saidaMinima} value={saida} onChange={(e) => setSaida(e.target.value)} />
      </div>
      <Campo como="select" name="status" rotulo="Status do pagamento" value={status} onChange={(e) => setStatus(e.target.value)}>
        {Object.entries(ROTULO_STATUS_RESERVA).map(([valor, rotulo]) => (
          <option key={valor} value={valor}>
            {rotulo}
          </option>
        ))}
      </Campo>
      {emAndamento && <small className="dica-func">Estadia em andamento: para estender, mantenha a entrada e mude só a saída.</small>}
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Concluir edição
        </Botao>
        <Botao to={voltar} cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}

function Apagar({ reserva, aoApagar }) {
  const { chamar } = useFuncionario();
  const { enviando, erro, enviar } = useEnvio();
  const apagar = () =>
    enviar(async () => {
      await chamar(`/func/reservas/${reserva.id}`, { metodo: "DELETE" });
      aoApagar();
    });
  return (
    <>
      <p className="pergunta">
        Deseja apagar a reserva do quarto {reserva.quarto} de “{reserva.nome_cliente}” ({reserva.cod_cliente})?
      </p>
      <Mensagem>{erro?.message}</Mensagem>
      <Botao to={`/app/reservas/${reserva.id}`} cor="perigo">
        Cancelar
      </Botao>
      <Botao cor="vermelho" onClick={apagar} disabled={enviando}>
        Apagar reserva
      </Botao>
    </>
  );
}
