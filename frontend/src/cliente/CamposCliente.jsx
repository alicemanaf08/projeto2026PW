import Campo from "../componentes/Campo.jsx";
import { hojeIso } from "../lib/formatar.js";

export const CAMPOS_VAZIOS = {
  nome: "", rua: "", numero: "", bairro: "", cidade: "", estado: "", cpf: "", nascimento: "", telefone: "", email: "",
};

export default function CamposCliente({ valores, aoMudar, visiveis = false }) {
  const campo = (nome, rotulo, extra = {}) => (
    <Campo
      name={nome}
      rotulo={rotulo}
      rotuloOculto={!visiveis && extra.type !== "date"}
      placeholder={visiveis ? undefined : rotulo}
      value={valores[nome]}
      onChange={(e) => aoMudar(nome, e.target.value)}
      {...extra}
    />
  );
  const r = (noCadastro, naEdicao) => (visiveis ? naEdicao : noCadastro);
  return (
    <>
      {campo("nome", r("Insira seu nome", "Nome"), { autoComplete: "name", maxLength: 200 })}
      {campo("rua", r("Insira sua rua", "Rua"))}
      <div className="linha-2">
        {campo("numero", r("Número", "Número"), { inputMode: "numeric", maxLength: 6 })}
        {campo("bairro", "Bairro")}
        {campo("cidade", "Cidade")}
        {campo("estado", "Estado")}
      </div>
      {campo("cpf", r("Insira seu CPF", "CPF"), { inputMode: "numeric", maxLength: 14 })}
      {campo("nascimento", "Data de nascimento", { type: "date", autoComplete: "bday", max: hojeIso() })}
      {campo("telefone", r("Insira seu telefone com DDD", "Telefone com DDD"), { inputMode: "tel", maxLength: 15, autoComplete: "tel" })}
      {campo("email", r("Insira seu e-mail", "E-mail"), { type: "email", autoComplete: "email" })}
    </>
  );
}

export const SENHA = { type: "password", inputMode: "numeric", maxLength: 8 };
