import { useId } from "react";

export default function Campo({ rotulo, rotuloOculto = false, erro, dica, como = "input", className = "", ...resto }) {
  const id = useId();
  const Tag = como;
  return (
    <label className={`campo${erro ? " com-erro" : ""} ${className}`.trim()} htmlFor={id}>
      {rotulo && <span className={rotuloOculto ? "so-leitor" : undefined}>{rotulo}</span>}
      <Tag id={id} aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-e` : undefined} {...resto} />
      {dica && <small>{dica}</small>}
      {erro && (
        <small id={`${id}-e`} className="erro-campo">
          {erro}
        </small>
      )}
    </label>
  );
}
