import { useNavigate } from "react-router-dom";
import { IconeSeta } from "./Icones.jsx";

export default function Voltar({ para, className = "" }) {
  const ir = useNavigate();
  return (
    <button type="button" className={`voltar ${className}`.trim()} aria-label="Voltar" onClick={() => (para ? ir(para) : ir(-1))}>
      <IconeSeta />
    </button>
  );
}
