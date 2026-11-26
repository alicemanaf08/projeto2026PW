import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { useCliente } from "./ContextoCliente.jsx";

export function useCarregar(chave, buscar) {
  const { recarregar: conferirSessao } = useCliente();
  const [estado, setEstado] = useState({ chave: null, dados: null, erro: null });
  const [versao, setVersao] = useState(0);
  const funcao = useRef(buscar);
  funcao.current = buscar;

  useEffect(() => {
    let vale = true;
    const pedido = funcao.current ? funcao.current() : api.get(chave);
    pedido.then(
      (dados) => vale && setEstado({ chave, dados, erro: null }),
      (erro) => {
        if (!vale) return;
        if (erro.status === 401) conferirSessao();
        setEstado({ chave, dados: null, erro });
      },
    );
    return () => {
      vale = false;
    };
  }, [chave, versao, conferirSessao]);

  const atual = estado.chave === chave;
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, carregando: !atual, recarregar };
}

export function useEnvio() {
  const { recarregar: conferirSessao } = useCliente();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const ocupado = useRef(false);

  const enviar = useCallback(
    async (acao) => {
      if (ocupado.current) return;
      ocupado.current = true;
      setEnviando(true);
      setErro(null);
      try {
        await acao();
      } catch (e) {
        if (e.status === 401) conferirSessao();
        setErro(e);
      } finally {
        ocupado.current = false;
        setEnviando(false);
      }
    },
    [conferirSessao],
  );

  return { enviando, erro, enviar };
}
