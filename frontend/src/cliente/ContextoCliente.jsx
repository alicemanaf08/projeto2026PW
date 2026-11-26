import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";

const Ctx = createContext(null);
export const useCliente = () => useContext(Ctx);

export function ProvedorCliente({ children }) {
  const [cliente, setCliente] = useState(undefined);

  const recarregar = useCallback(async () => {
    try {
      setCliente(await api.get("/cliente/me"));
    } catch {
      setCliente(null);
    }
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const entrar = useCallback(async (login, senha) => {
    const r = await api.post("/cliente/login", { login, senha });
    setCliente(r.cliente);
    return r.cliente;
  }, []);

  const sair = useCallback(async () => {
    await api.post("/cliente/logout").catch(() => {});
    setCliente(null);
  }, []);

  const valor = useMemo(
    () => ({ cliente, entrar, sair, recarregar, atualizar: setCliente }),
    [cliente, entrar, sair, recarregar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
