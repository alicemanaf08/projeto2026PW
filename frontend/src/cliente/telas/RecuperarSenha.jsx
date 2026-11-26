import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { FundoClaro } from "../comum.jsx";
import { useEnvio } from "../ganchos.js";

export default function RecuperarSenha() {
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [demo, setDemo] = useState(null);

  const pedirCodigo = async () => {
    const r = await api.post("/senha/email", { email: email.trim() });
    setDemo(r.codigo_demo);
  };
  const conferirCodigo = async () => {
    const dados = { email: email.trim(), codigo: codigo.trim() };
    const r = await api.post("/senha/codigo", dados);
    ir("/senha/nova", { state: { ...dados, contas: r.contas } });
  };

  return (
    <FundoClaro titulo="Insira seu e-mail para recuperar a sua senha">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(demo === null ? pedirCodigo : conferirCodigo);
        }}
      >
        <Campo name="email" rotulo="Insira seu e-mail" rotuloOculto placeholder="Insira seu e-mail" type="email" autoComplete="email" value={email} readOnly={demo !== null} onChange={(e) => setEmail(e.target.value)} />
        <p className="explicacao">Um código será enviado na sua caixa de entrada do e-mail, insira ele para prosseguir</p>
        {demo !== null && (
          <>
            <Mensagem tipo="ok">Seu código é {demo}</Mensagem>
            <Campo name="codigo" rotulo="Insira o código enviado" rotuloOculto placeholder="Insira o código enviado" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          </>
        )}
        <Mensagem>{erro?.message}</Mensagem>
        <div className="acoes">
          <Botao type="submit" cor="amarelo" disabled={enviando}>
            Confirmar
          </Botao>
          <Botao to="/" cor="contorno">
            Cancelar
          </Botao>
        </div>
      </form>
    </FundoClaro>
  );
}
