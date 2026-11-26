import { Link } from "react-router-dom";

export default function Botao({ cor = "verde", to, grande = false, bloco = false, className = "", ...resto }) {
  const cls = ["btn", `btn-${cor}`, grande && "btn-grande", bloco && "btn-bloco", className].filter(Boolean).join(" ");
  if (to) return <Link to={to} className={cls} {...resto} />;
  return <button type="button" className={cls} {...resto} />;
}
