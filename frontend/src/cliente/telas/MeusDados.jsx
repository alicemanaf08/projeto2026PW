import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { cpf, dataBr, telefone } from "../../lib/formatar.js";
import { Aviso } from "../comum.jsx";
import { useCliente } from "../ContextoCliente.jsx";
import { enderecoCompleto } from "../regras.js";

export default function MeusDados() {
  const { cliente: c } = useCliente();
  return (
    <Cartao voltar="/inicio" tom="laranja" estreito titulo={c.nome}>
      <Aviso />
      <dl className="meus-dados">
        <Linha rotulo="Endereço">{enderecoCompleto(c)}</Linha>
        <Linha rotulo="Telefone">{telefone(c.telefone)}</Linha>
        <Linha rotulo="CPF">{cpf(c.cpf)}</Linha>
        <Linha rotulo="E-mail">{c.email}</Linha>
        <Linha rotulo="Data de nascimento">{dataBr(c.nascimento)}</Linha>
        {c.relacionados && <Linha rotulo="Relacionados">{c.relacionados}</Linha>}
        <Linha rotulo="Senha">••••••••</Linha>
        <Linha rotulo="Código">{c.codigo}</Linha>
      </dl>
      <div className="acoes">
        <Botao to="/meus-dados/editar" cor="amarelo">
          Editar dados
        </Botao>
      </div>
    </Cartao>
  );
}

function Linha({ rotulo, children }) {
  return (
    <div>
      <dt>{rotulo}:</dt> <dd>{children}</dd>
    </div>
  );
}
