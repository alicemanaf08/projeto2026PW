import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import CamposCliente, { CAMPOS_VAZIOS, SENHA } from "../CamposCliente.jsx";
import { FundoClaro } from "../comum.jsx";
import { useEnvio } from "../ganchos.js";
import { corpoCliente } from "../regras.js";

export default function Cadastro() {
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [f, setF] = useState({ ...CAMPOS_VAZIOS, senha: "", confirmar_senha: "" });
  const mudar = (nome, valor) => setF((antes) => ({ ...antes, [nome]: valor }));
  const senha = (nome, rotulo) => (
    <Campo name={nome} rotulo={rotulo} rotuloOculto placeholder={rotulo} autoComplete="new-password" {...SENHA} value={f[nome]} onChange={(e) => mudar(nome, e.target.value)} />
  );

  return (
    <FundoClaro titulo="Insira seus dados para realizar o cadastro">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(async () => {
            const r = await api.post("/cliente/cadastro", corpoCliente(f));
            ir("/cadastro/pronto", { replace: true, state: { codigo: r.codigo } });
          });
        }}
      >
        <CamposCliente valores={f} aoMudar={mudar} />
        <div className="grupo-senha">
          {senha("senha", "Crie uma senha (até 8 números)")}
          {senha("confirmar_senha", "Confirme a sua senha")}
        </div>
        <Mensagem>{erro?.message}</Mensagem>
        <div className="acoes">
          <Botao type="submit" cor="amarelo" disabled={enviando}>
            Confirmar cadastro
          </Botao>
          <Botao to="/" cor="contorno">
            Cancelar
          </Botao>
        </div>
      </form>
    </FundoClaro>
  );
}
