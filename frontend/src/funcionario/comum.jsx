import { useLocation } from "react-router-dom";
import Botao from "../componentes/Botao.jsx";
import Campo from "../componentes/Campo.jsx";
import Carregando from "../componentes/Carregando.jsx";
import Mensagem from "../componentes/Mensagem.jsx";
import { foiCancelado } from "../lib/api.js";
import { cpf, dataBr, hojeIso, moeda, telefone } from "../lib/formatar.js";
import { camposDe } from "./pessoas.js";

export function Espera({ busca, voltar = "/app" }) {
  if (busca.carregando) return <Carregando />;
  if (!busca.erro) return null;
  return (
    <>
      <Mensagem>{foiCancelado(busca.erro) ? "Ação cancelada: o código não foi informado." : busca.erro.message}</Mensagem>
      <Botao cor="amarelo" onClick={busca.recarregar}>
        Tentar de novo
      </Botao>
      <Botao to={voltar} cor="contorno">
        Voltar
      </Botao>
    </>
  );
}

export function Aviso() {
  const { state } = useLocation();
  return <Mensagem tipo="ok">{state?.aviso}</Mensagem>;
}

export const Sucesso = ({ children }) => <p className="sucesso-func">{children}</p>;

const par = (rotulo, valor) => (
  <p>
    <span className="rot">{rotulo}:</span> {valor}
  </p>
);

export function DadosPessoa({ pessoa, tipo }) {
  const endereco = `${pessoa.rua}, número ${pessoa.numero}, bairro ${pessoa.bairro}, cidade ${pessoa.cidade}, estado ${pessoa.estado}`;
  return (
    <div className="dados">
      <h3>“{pessoa.nome}”</h3>
      {par("Código", pessoa.codigo)}
      {par("CPF", cpf(pessoa.cpf))}
      {par("Data de nascimento", dataBr(pessoa.nascimento))}
      {par("Telefone", telefone(pessoa.telefone))}
      {tipo === "cliente" ? par("E-mail", pessoa.email) : par("Cargo", pessoa.cargo)}
      {par("Endereço", endereco)}
      {tipo === "cliente" && par("Relacionados", pessoa.relacionados || "---")}
    </div>
  );
}

const ROTULOS = {
  nome: "Nome completo",
  cpf: "CPF",
  nascimento: "Data de nascimento",
  telefone: "Telefone com DDD",
  email: "E-mail",
  cargo: "Cargo",
  rua: "Rua",
  numero: "Número",
  bairro: "Bairro",
  cidade: "Cidade",
  estado: "Estado",
  relacionados: "Outro cliente relacionado a esse (código)",
};
const EXTRA = {
  nome: { maxLength: 200, autoComplete: "off" },
  cpf: { inputMode: "numeric", maxLength: 14 },
  get nascimento() {
    return { type: "date", max: hojeIso() };
  },
  telefone: { inputMode: "tel", maxLength: 15 },
  email: { type: "email" },
  numero: { inputMode: "numeric", maxLength: 6 },
  estado: { maxLength: 40 },
};

const PARES = { numero: "bairro", cidade: "estado" };
const SEGUNDOS = new Set(Object.values(PARES));

export function CamposPessoa({ tipo, valores, aoMudar }) {
  return (
    <>
      {camposDe(tipo).map((k) => {
        const campo = (
          <Campo key={k} name={k} rotulo={ROTULOS[k]} value={valores[k]} onChange={(e) => aoMudar(k, e.target.value)} {...EXTRA[k]} />
        );
        return PARES[k] ? <div key={k} className="par-func">{campo}{PARES[k] && <Campo key={PARES[k]} name={PARES[k]} rotulo={ROTULOS[PARES[k]]} value={valores[PARES[k]]} onChange={(e) => aoMudar(PARES[k], e.target.value)} {...EXTRA[PARES[k]]} />}</div> : SEGUNDOS.has(k) ? null : campo;
      })}
    </>
  );
}

export const ROTULO_STATUS_QUARTO = { livre: "Livre", reservado: "Reservado", interditado: "Interditado" };

export const ROTULO_STATUS_ANDAR = { livre: "Livre", "todo reservado": "Todo reservado", interditado: "Interditado" };
export const CLASSE_STATUS_ANDAR = { livre: "livre", "todo reservado": "reservado", interditado: "interditado" };

export const ROTULO_STATUS_RESERVA = {
  pendente: "Aguardando pagamento",
  confirmada: "Confirmada (pagamento no caixa)",
  paga: "Paga (PIX)",
};

export function DadosReserva({ reserva, comCliente = true }) {
  return (
    <div className="dados">
      {comCliente && reserva.nome_cliente && <h3>“{reserva.nome_cliente}”</h3>}
      {comCliente && par("Código do cliente", reserva.cod_cliente)}
      {par("Quarto", reserva.quarto)}
      {par("Entrada", dataBr(reserva.entrada))}
      {par("Saída", dataBr(reserva.saida))}
      {par("Valor", moeda(reserva.valor))}
      {reserva.status && par("Status", ROTULO_STATUS_RESERVA[reserva.status] ?? reserva.status)}
      {reserva.invalida && par("Atenção", "RESERVA INVÁLIDA: quarto interditado")}
    </div>
  );
}
