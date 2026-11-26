import Cartao from "./Cartao.jsx";

export default function EmBreve({ tela, nome, etapa, compacto = false }) {
  const miolo = (
    <div className="em-breve">
      {compacto && <h2>{nome}</h2>}
      <p>
        <span className="selo">
          tela {tela} do design · Etapa {etapa}
        </span>
      </p>
      <p>Esta tela ainda não foi construída.</p>
    </div>
  );
  return compacto ? miolo : <Cartao titulo={nome}>{miolo}</Cartao>;
}
