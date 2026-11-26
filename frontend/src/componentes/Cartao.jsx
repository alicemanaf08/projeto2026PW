import Voltar from "./Voltar.jsx";

export default function Cartao({ titulo, voltar, tom, estreito = false, children }) {
  return (
    <section className={["cartao", estreito && "estreito", tom && `tom-${tom}`].filter(Boolean).join(" ")}>
      {voltar && <Voltar para={voltar === true ? undefined : voltar} />}
      {titulo && <h2>{titulo}</h2>}
      {children}
    </section>
  );
}
