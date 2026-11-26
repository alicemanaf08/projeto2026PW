import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import { TIPOS } from "../pessoas.js";

export default function BuscarPessoa({ tipo }) {
  const t = TIPOS[tipo];
  const ir = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      noValidate
      className="form-func centro"
      onSubmit={(e) => {
        e.preventDefault();
        ir(`${t.busca}/resultados?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <p>{t.pedido}</p>
      <Campo name="q" rotulo={t.pedido} rotuloOculto className="busca-topo" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <small className="dica-func"></small>
      <Botao type="submit" cor="amarelo">
        Buscar
      </Botao>
    </form>
  );
}
