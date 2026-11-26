import { useState } from "react";
import { Link } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { Aviso } from "../comum.jsx";
import { SENHA } from "../CamposCliente.jsx";
import { useCliente } from "../ContextoCliente.jsx";
import { useEnvio } from "../ganchos.js";

export default function Login() {
  const { entrar } = useCliente();
  const { enviando, erro, enviar } = useEnvio();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");

  return (
    <main className="entrada">
      <div className="lado">
        <img src="/img/logo.png" alt="Hotel Shiva" />
      </div>
      <div className="form">
        <h1>Seja Bem Vindo!</h1>
        <h2>Faça Seu Login Abaixo</h2>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            enviar(() => entrar(login.trim(), senha));
          }}
        >
          <Aviso />
          <Campo name="login" rotulo="Insira seu código de cliente ou e-mail" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} />
          <Campo name="senha" rotulo="Insira sua senha" autoComplete="current-password" {...SENHA} value={senha} onChange={(e) => setSenha(e.target.value)} />
          <Mensagem>{erro?.message}</Mensagem>
          {erro?.extra?.naoEncontrado && (
            <p className="centro">
              Ainda não tem conta? <Link to="/cadastro">Cadastre-se</Link>
            </p>
          )}
          <div className="centro">
            <Botao type="submit" cor="laranja" disabled={enviando}>
              Entrar
            </Botao>
          </div>
        </form>
        <div className="rodape">
          <span>
            Esqueceu sua senha? <Link to="/senha">Recuperar senha</Link>
          </span>
          <span>
            É novo por aqui? <Link to="/cadastro">Fazer cadastro</Link>
          </span>
        </div>
      </div>
    </main>
  );
}
