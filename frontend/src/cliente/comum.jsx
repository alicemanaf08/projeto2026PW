import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Botao from "../componentes/Botao.jsx";
import Campo from "../componentes/Campo.jsx";
import Carregando from "../componentes/Carregando.jsx";
import Cartao from "../componentes/Cartao.jsx";
import Mensagem from "../componentes/Mensagem.jsx";
import { dataBr, hojeIso, moeda, statusPagamento } from "../lib/formatar.js";
import { diaSeguinte } from "./regras.js";

export function FundoClaro({ titulo, children }) {
  return (
    <main className="fundo-claro">
      <h1>{titulo}</h1>
      <section className="cartao">{children}</section>
    </main>
  );
}

export function Espera({ busca, voltar, tom }) {
  if (busca.carregando) return <Carregando />;
  if (!busca.erro) return null;
  return (
    <Cartao voltar={voltar} tom={tom} estreito>
      <Mensagem>{busca.erro.message}</Mensagem>
      <div className="acoes">
        <Botao onClick={busca.recarregar}>Tentar de novo</Botao>
        <Botao to={voltar} cor="contorno">
          Voltar
        </Botao>
      </div>
    </Cartao>
  );
}

export function Aviso() {
  const { state } = useLocation();
  return <Mensagem tipo="ok">{state?.aviso}</Mensagem>;
}

export function CabecalhoQuarto({ quarto }) {
  return (
    <>
      <h2>Quarto {quarto.numero}</h2>
      <p className="descricao">{quarto.descricao}</p>
      {comodidades(quarto) && <p className="comodidades">{comodidades(quarto)}</p>}
    </>
  );
}

function comodidades(q) {
  const camas = (n, tipo) => n > 0 && `${n} cama${n > 1 ? "s" : ""} de ${tipo}`;
  return [camas(q.camas_casal, "casal"), camas(q.camas_solteiro, "solteiro"), q.ar ? "ar-condicionado" : "", q.banheira ? "banheira" : ""]
    .filter(Boolean)
    .join(" · ");
}

export function DadosReserva({ reserva, comStatus = false, comCliente = false }) {
  return (
    <div className="dados-reserva">
      <p>Data de entrada: {dataBr(reserva.entrada)}</p>
      <p>Data de saída: {dataBr(reserva.saida)}</p>
      <p>Valor: {moeda(reserva.valor)}</p>
      {comStatus && <p>Status: {reserva.invalida ? "INVÁLIDA (quarto interditado)" : statusPagamento(reserva.status)}</p>}
      {comCliente && <p>Código do cliente: {reserva.cod_cliente}</p>}
    </div>
  );
}

export function AvisoPagamento({ reserva, telefone }) {
  return (
    <div className="aviso-pagamento">
      <p className="destaque">
        Para realizar o pagamento entre em contato com o financeiro do hotel
        {telefone ? ` pelo número ${telefone}` : ""} ou PAGUE POR PIX (reembolso não é realizado pelo site).
      </p>
      <p>
        RESERVA SUJEITA A CANCELAMENTO AUTOMÁTICO: caso não seja paga em até 5 dias úteis antes da data de entrada
        selecionada, ela será automaticamente apagada do sistema.
      </p>
      {reserva.expira_em && (
        <p>
          Prazo para pagar esta reserva: <strong>{dataBr(reserva.expira_em)}</strong>, até o fim do dia.
        </p>
      )}
    </div>
  );
}

export function FormDatas({ inicial, textoBotao, cor = "verde", cancelar, aoConsultar }) {
  const [entrada, setEntrada] = useState(inicial?.entrada ?? "");
  const [saida, setSaida] = useState(inicial?.saida ?? "");
  const hoje = hojeIso();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        aoConsultar(entrada, saida);
      }}
    >
      <div className="datas">
        <Campo rotulo="Data de entrada" type="date" name="entrada" min={hoje} value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        <Campo rotulo="Data de saída" type="date" name="saida" min={diaSeguinte(entrada || hoje)} value={saida} onChange={(e) => setSaida(e.target.value)} />
      </div>
      <div className="acoes">
        <Botao type="submit" cor={cor}>
          {textoBotao}
        </Botao>
        {cancelar && (
          <Botao to={cancelar} cor="contorno-oliva">
            Cancelar
          </Botao>
        )}
      </div>
    </form>
  );
}

export function ConcordarTermos({ marcado, aoMudar, telefone }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="termos">
      <button type="button" className="link link-termos" onClick={() => setAberto(true)}>
        Termos e condições de cancelamento, reembolso e reservas do Hotel Shiva
      </button>
      <label className="marcar">
        <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} />
        Concordar
      </label>
      {aberto && <JanelaTermos telefone={telefone} fechar={() => setAberto(false)} />}
    </div>
  );
}

export function JanelaTermos({ telefone, fechar }) {
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fechar]);
  return (
    <div className="veu">
      <div className="caixa caixa-termos" role="dialog" aria-modal="true" aria-label="Termos e condições">
        <h2>Termos de cancelamento, reembolso e reservas</h2>
        <p>
          <small>Termos Hotel Shiva.</small>
        </p>
        <ol>
          <li>O valor da reserva é a diária do quarto multiplicada pelo número de noites.</li>
          <li>
            A reserva não paga é cancelada automaticamente quando faltam 5 dias úteis para a entrada. Se for feita
            dentro desse prazo, vale até o fim do dia em que foi feita.
          </li>
          <li>O pagamento pode ser feito por PIX no site ou com o financeiro do hotel.</li>
          <li>Pelo site só é possível alterar reserva não paga. Reserva paga só pode ser alterada pelo hotel.</li>
          <li>O cliente pode apagar a própria reserva em Minhas reservas.</li>
          <li>O reembolso não é feito pelo site: é tratado pelo financeiro do hotel{telefone ? `, ${telefone}` : ""}.</li>
        </ol>
        <div className="acoes">
          <Botao onClick={fechar} autoFocus>
            Fechar
          </Botao>
        </div>
      </div>
    </div>
  );
}
