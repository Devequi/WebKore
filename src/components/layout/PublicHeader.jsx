import { LogOut } from "lucide-react";
import { Button } from "../ui/Button.jsx";

export function PublicHeader({ onLogout, onProfile }) {
  return (
    <header className={`public-header ${onLogout ? "public-header--lobby" : ""}`}>
      <img src="/icons/logoWK.png" alt="WebKore" />
      <span>WebKore</span>
      <div className="public-header__actions">
      {onProfile && <Button type="button" variant="ghost" onClick={onProfile}>Meu perfil</Button>}
      {onLogout && (
        <Button className="public-header__logout" icon={LogOut} onClick={onLogout} type="button" variant="ghost">
          Sair
        </Button>
      )}
      </div>
    </header>
  );
}
