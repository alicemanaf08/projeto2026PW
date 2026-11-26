import { useCallback, useEffect, useRef, useState } from "react";
import { foiCancelado } from "../lib/api.js";

export function useCarregar(chave, buscar) {
  const [estado, setEstado] = useState({ chave: null, dados: null, erro: null });
  const [versao, setVersao] = useState(0);
  const funcao = useRef(buscar);
  funcao.current = buscar;

  useEffect(() => {
    let vale = true;
    funcao.current().then(
      (dados) => vale && setEstado({ chave, dados, erro: null }),
      (erro) => vale && setEstado({ chave, dados: null, erro }),
    );
    return () => {
      vale = false;
    };
  }, [chave, versao]);

  const atual = estado.chave === chave;
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, carregando: !atual, recarregar };
}

export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const ocupado = useRef(false);

  const enviar = useCallback(async (acao) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      if (!foiCancelado(e)) setErro(e);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }, []);

  return { enviando, erro, enviar };
}
