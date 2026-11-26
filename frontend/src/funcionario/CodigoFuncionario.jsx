import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Botao from "../componentes/Botao.jsx";
import Campo from "../componentes/Campo.jsx";
import Mensagem from "../componentes/Mensagem.jsx";
import { api, ErroApi } from "../lib/api.js";

const Ctx = createContext(null);

export const useFuncionario = () => useContext(Ctx);

const TEXTO_INVALIDO = {
  gerente: "CÓDIGO DE GERENTE INVÁLIDO! Digite novamente",
  funcionario: "CÓDIGO DE FUNCIONÁRIO INVÁLIDO! Digite novamente",
};

export function ProvedorFuncionario({ children }) {
  const [pedido, setPedido] = useState(null);

  const garantirCodigo = useCallback(
    ({ gerente = false } = {}) =>
      new Promise((resolve, reject) => {
        setPedido({ gerente, resolve, reject });
      }),
    [],
  );

  const chamar = useCallback(
    async (caminho, opcoes = {}, { gerente = false } = {}) => {
      const codigo = await garantirCodigo({ gerente });
      return api(caminho, { ...opcoes, codigo });
    },
    [garantirCodigo],
  );

  const valor = useMemo(() => ({ chamar, garantirCodigo }), [chamar, garantirCodigo]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      {pedido && <PedirCodigo pedido={pedido} fechar={() => setPedido(null)} />}
    </Ctx.Provider>
  );
}

function PedirCodigo({ pedido, fechar }) {
  const { gerente, resolve, reject } = pedido;
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar(e) {
    e.preventDefault();
    const codigo = texto.trim().toUpperCase();
    setEnviando(true);
    setErro("");
    try {
      await api.post("/func/validar", { gerente }, { codigo });
      fechar();
      resolve(codigo);
    } catch (err) {
      if (err instanceof ErroApi && err.status === 403) setErro(TEXTO_INVALIDO[gerente ? "gerente" : "funcionario"]);
      else setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  function cancelar() {
    fechar();
    reject(new ErroApi("Cancelado.", 0, { cancelado: true }));
  }

  return (
    <div className="veu" role="dialog" aria-modal="true" aria-labelledby="titulo-codigo">
      <form className="caixa" onSubmit={confirmar}>
        <h2 id="titulo-codigo">{gerente ? "Insira o código de gerente para continuar a ação" : "Insira o seu código de funcionário"}</h2>
        <Campo
          rotulo="Código"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={gerente ? "GRXXXXX (gerente)" : "FNXXXXX"}
          autoFocus
          autoComplete="off"
        />
        <Mensagem>{erro}</Mensagem>
        <div style={{ display: "grid", gap: ".6rem", marginTop: ".6rem" }}>
          <Botao type="submit" cor={gerente ? "vermelho" : "amarelo"} disabled={enviando || !texto.trim()}>
            {gerente ? "Continuar" : "Confirmar"}
          </Botao>
          <Botao cor="contorno" onClick={cancelar}>
            Cancelar
          </Botao>
        </div>
      </form>
    </div>
  );
}
