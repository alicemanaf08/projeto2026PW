import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";

export default function BuscarQuarto() {
  const ir = useNavigate();
  const [numero, setNumero] = useState("");
  const limpo = numero.trim().toUpperCase();
  return (
    <form
      noValidate
      className="form-func centro"
      onSubmit={(e) => {
        e.preventDefault();
        if (limpo) ir(`/app/quartos/${encodeURIComponent(limpo)}`);
      }}
    >
      <p>Insira o número do quarto para fazer a busca (EX: A1)</p>
      <Campo name="numero" rotulo="Número do quarto" rotuloOculto className="busca-topo" value={numero} maxLength={4} onChange={(e) => setNumero(e.target.value)} autoFocus />
      <Botao type="submit" cor="amarelo" disabled={!limpo}>
        Buscar
      </Botao>
      <Botao to="/app/andares" cor="contorno">
        Mapa de andares
      </Botao>
    </form>
  );
}
