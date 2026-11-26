import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { SENHA } from "../CamposCliente.jsx";
import { FundoClaro } from "../comum.jsx";
import { useEnvio } from "../ganchos.js";

export default function NovaSenha() {
  const { state } = useLocation();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [conta, setConta] = useState("");
  if (!state?.email || !state?.codigo) return <Navigate to="/senha" replace />;
  const contas = state.contas ?? [];
  const varias = contas.length > 1;

  const campo = (nome, rotulo, valor, mudar) => (
    <Campo name={nome} rotulo={rotulo} rotuloOculto placeholder={rotulo} autoComplete="new-password" {...SENHA} value={valor} onChange={(e) => mudar(e.target.value)} />
  );

  return (
    <FundoClaro titulo="Insira a sua NOVA senha">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(async () => {
            await api.post("/senha/nova", {
              email: state.email, codigo: state.codigo, senha, confirmar_senha: confirmar,
              ...(conta && { codigo_cliente: conta }),
            });
            const aviso = varias
              ? `Senha da conta ${conta} alterada. Entre com o código ${conta} e a nova senha.`
              : "Senha alterada. Entre com a nova senha.";
            ir("/", { replace: true, state: { aviso } });
          });
        }}
      >
        {varias && (
          <fieldset className="contas">
            <legend>Esse e-mail tem mais de uma conta. Qual vai receber a nova senha?</legend>
            {contas.map((c) => (
              <label key={c.codigo} className="marcar">
                <input type="radio" name="conta" value={c.codigo} checked={conta === c.codigo} onChange={() => setConta(c.codigo)} />
                {c.codigo} · {c.nome}
              </label>
            ))}
          </fieldset>
        )}
        {campo("senha", "Digite sua nova senha", senha, setSenha)}
        {campo("confirmar_senha", "Confirme a sua senha", confirmar, setConfirmar)}
        <Mensagem>{erro?.message}</Mensagem>
        <div className="acoes">
          <Botao type="submit" cor="amarelo" disabled={enviando}>
            Finalizar
          </Botao>
          <Botao to="/" cor="contorno">
            Cancelar
          </Botao>
        </div>
      </form>
    </FundoClaro>
  );
}
